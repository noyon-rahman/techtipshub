import { useNavigate } from "@tanstack/react-router";
import { Button } from "@heroui/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LuEye, LuRotateCcw, LuTriangleAlert } from "react-icons/lu";
import { toast } from "sonner";
import { useComposerEditor } from "@/components/editor/rich-text-editor";
import { manageBlogsPath } from "@/lib/blog-routes";
import { deleteCoverAsset } from "@/services/composer";
import type { IBlog } from "@techtipshub/shared";
import {
  BlogFormData,
  DraftField,
  buildUpdatePayload,
  describeFailure,
  validateDraft,
  wordCount,
} from "./composer-utils";
import CoverUpload from "./cover-upload";
import {
  BottomActions,
  COMMON_TAGS,
  ComposerToolbar,
  EditorBody,
  EditorShell,
  PreviewModal,
  PublishingDetails,
  SavingOverlay,
  StatusMark,
  WritingPane,
  categoryName,
} from "./editor-shell";
import { useCategoryList, useUpdateAdminArticle } from "./hooks";
import { useCoverAsset } from "./use-cover-asset";
import { useUnsavedChangesGuard } from "./use-unsaved-changes-guard";

/**
 * What the server says a blog currently is.
 *
 * The summary is not stored by the API (the Blog model has no field for it),
 * so an edit starts with none and the field is kept out of the comparison:
 * adding one never makes the form look dirty, and never gets saved.
 */
const initialValues = (blog: IBlog): BlogFormData => ({
  title: blog.title ?? "",
  content: blog.content ?? "",
  category: blog.category?._id ?? "",
  tags: blog.tags ?? [],
  description: blog.description ?? "",
  // A row written before access was a choice has no value and was members only.
  access: blog.access === "public" ? "public" : "members",
});

/** The fields a save actually writes, for the "unsaved" check. */
const editableFingerprint = (values: BlogFormData) =>
  JSON.stringify({
    title: values.title,
    content: values.content,
    category: values.category,
    tags: values.tags,
    description: values.description ?? "",
    access: values.access,
  });

/**
 * The admin article editor, at `/articles/<id>/edit`.
 *
 * Same tool as the composer - `EditorShell`, `WritingPane`, the same details
 * panel - so moving between writing and editing is moving between pages of one
 * editor. What differs is all about being safe to edit something readers can
 * already see: changes are measured against the saved blog, the primary button
 * says whether there is anything to save, and leaving asks first.
 *
 * It is keyed by the article id rather than its slug, so retitling the piece
 * does not change the address the admin is working at.
 */
const EditArticleScreen = ({ blog }: { blog: IBlog }) => {
  const navigate = useNavigate();
  const categoryList = useCategoryList();
  // An admin edits other authors' articles, which only the admin endpoint
  // accepts.
  const adminUpdate = useUpdateAdminArticle();
  const { isPending } = adminUpdate;

  const authorId =
    typeof blog.author === "object" && blog.author
      ? blog.author._id
      : undefined;

  const initial = useMemo(() => initialValues(blog), [blog]);

  const [values, setValues] = useState<BlogFormData>(initial);
  const [savedFingerprint, setSavedFingerprint] = useState(() =>
    editableFingerprint(initial),
  );
  // The success toast is owned by this screen, not the mutation, so it waits
  // until React has re-rendered with the new baseline.
  const savedRef = useRef(false);
  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState<Partial<Record<DraftField, string>>>({});
  const [previewOpen, setPreviewOpen] = useState(false);
  // The public address, which the admin editor exposes to the admin.
  const [slug, setSlug] = useState(blog.slug ?? "");
  const [savedSlug, setSavedSlug] = useState(blog.slug ?? "");
  const [slugError, setSlugError] = useState<string | undefined>();

  // A cover picked here uploads at once, and its asset is deleted if the edit
  // is abandoned before the update is accepted.
  const {
    file,
    fileUrl,
    status: coverStatus,
    progress: coverProgress,
    failedMessage: coverFailure,
    pick: pickCover,
    drop: dropCover,
    keep: keepCover,
  } = useCoverAsset();
  // The blog's cover as the server has it, or as this session just saved it.
  const [savedCover, setSavedCover] = useState<string | null>(blog.coverImage);
  // The API cannot delete a stored cover, so "remove" only hides it on screen.
  const [coverRemoved, setCoverRemoved] = useState(false);

  // The strip previews the file the author picked, whether or not it uploaded
  // yet, so the image does not blank while the upload runs or fails.
  const displayedCover = coverRemoved ? null : (fileUrl ?? savedCover);

  const titleRef = useRef<HTMLTextAreaElement>(null);
  // Object URLs made for a just-saved cover, so the image stays on screen after
  // the pick's own preview is released; freed when the page unmounts.
  const savedPreviewUrls = useRef<string[]>([]);
  useEffect(
    () => () => {
      for (const url of savedPreviewUrls.current) URL.revokeObjectURL(url);
    },
    [],
  );

  const update = useCallback(
    <K extends keyof BlogFormData>(key: K, value: BlogFormData[K]) => {
      setValues((current) => ({ ...current, [key]: value }));
      // Clear a field's error as soon as it holds something valid again.
      if (key === "tags") {
        if (Array.isArray(value) && value.length) {
          setErrors((current) => ({ ...current, tags: undefined }));
        }
        return;
      }
      if (typeof value === "string" && value.trim()) {
        setErrors((current) => ({ ...current, [key]: undefined }));
      }
    },
    [],
  );

  const editor = useComposerEditor({
    value: values.content,
    onChange: (html) => update("content", html),
  });

  /* ---------------------------------------------------------------- effects */

  const slugChanged = slug.trim() !== savedSlug;

  const dirty =
    editableFingerprint(values) !== savedFingerprint ||
    Boolean(file) ||
    coverStatus === "uploading" ||
    slugChanged;

  const dirtyLabels = useMemo(() => {
    const labels: string[] = [];
    if (values.title.trim() !== initial.title.trim()) labels.push("title");
    if (values.content !== initial.content) labels.push("body");
    if (values.category !== initial.category) labels.push("category");
    if (values.tags.join(",") !== initial.tags.join(",")) labels.push("tags");
    if (values.access !== initial.access) labels.push("who can read it");
    if (file) labels.push("cover image");
    // `dirty` also counts an upload that has no file left to show, so the
    // label list follows it rather than leaving it unexplained.
    else if (coverStatus === "uploading") labels.push("cover image");
    if (slugChanged) labels.push("address");
    return labels;
  }, [values, initial, file, coverStatus, slugChanged]);

  /* ---------------------------------------------------------------- actions */

  // The details panel is rendered twice: in the rail of a wide screen and in
  // the band under the piece on a narrow one. Only one of the two is visible,
  // so the field is looked up by `ClientRect` rather than by id.
  const findVisible = (selector: string) =>
    Array.from(document.querySelectorAll<HTMLElement>(selector)).find(
      (element) => element.getClientRects().length > 0,
    );

  const focusField = (field: DraftField) => {
    if (field === "content") {
      editor?.chain().focus().run();
      window.scrollTo({ top: 260, behavior: "smooth" });
      return;
    }

    if (field === "category" || field === "tags") {
      if (field === "category") {
        const trigger = findVisible('button[id$="-category"]');
        trigger?.scrollIntoView({ behavior: "smooth", block: "center" });
        trigger?.focus();
        trigger?.click();
        return;
      }
      const tags = findVisible('[id$="-tags"]');
      tags?.scrollIntoView({ behavior: "smooth", block: "center" });
      tags?.focus();
      return;
    }

    titleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    titleRef.current?.focus();
  };

  const focusSlug = () => {
    const input = findVisible('[id$="-slug"]');
    input?.scrollIntoView({ behavior: "smooth", block: "center" });
    input?.focus();
  };

  const save = () => {
    if (coverStatus === "uploading" || isPending) return;

    // An existing blog already has a cover, so only a newly chosen file has to
    // be there for the update payload.
    const hasCover = Boolean(file || savedCover);
    const found = validateDraft(values, hasCover);
    setErrors(found);

    const first = (
      ["title", "content", "category", "tags"] as DraftField[]
    ).find((field) => found[field]);
    if (first) {
      focusField(first);
      toast.error(found[first], { id: "edit-check" });
      return;
    }

    // The API normalises the address it receives, so this only rejects
    // something too short to be a slug.
    const nextAddress = slug.trim();
    if (nextAddress.length < 3) {
      const message = "The address needs at least 3 characters.";
      setSlugError(message);
      focusSlug();
      toast.error(message, { id: "edit-check" });
      return;
    }
    setSlugError(undefined);

    const adminExtra = {
      ...(authorId ? { userId: authorId } : {}),
      slug: nextAddress,
    };

    const settle = (data: IBlog) => {
      // Whatever is on screen is the article's from here, so abandoning this
      // screen must not delete the cover this session uploaded.
      keepCover();
      setCoverRemoved(false);
      // The pick's own preview URL is released when the file is replaced; this
      // copy keeps the just-saved image on screen until the stored one lands.
      if (file) {
        const kept = URL.createObjectURL(file);
        savedPreviewUrls.current.push(kept);
        setSavedCover(kept);
      }
      setSavedFingerprint(editableFingerprint(values));

      // The admin editor sends its own address and is keyed by id, so it stays
      // put across a retitle.
      if (data.slug) {
        setSlug(data.slug);
        setSavedSlug(data.slug);
      }
      setSlugError(undefined);

      // A long article leaves the author at the bottom; show them the top,
      // where the state line now says the change is live.
      window.scrollTo({ top: 0, behavior: "smooth" });
      savedRef.current = true;
    };

    adminUpdate.mutate(
      {
        id: blog._id,
        payload: buildUpdatePayload(values, file, adminExtra),
      },
      {
        onSuccess: (result) => settle(result.data),
        onError: (error) => {
          toast.error(describeFailure(error, "The changes were not saved."), {
            id: "edit-saved-failed",
          });
        },
      },
    );
  };

  // This screen owns the success toast, so it waits for the new baseline.
  useEffect(() => {
    if (!savedRef.current) return;
    savedRef.current = false;
    toast.success("Changes saved", { id: "edit-saved" });
  }, [savedFingerprint]);

  const discard = () => {
    setValues(initial);
    setErrors({});
    setSlug(savedSlug);
    setSlugError(undefined);
    // A replacement that was never saved belongs to nobody now.
    dropCover();
    setCoverRemoved(false);
    setSavedCover(blog.coverImage);
    setTagInput("");
    editor?.commands.setContent(initial.content || "", { emitUpdate: false });
    toast("Reverted to the published version", { id: "edit-discard" });
  };

  const { prompt, askToLeave } = useUnsavedChangesGuard({
    dirty,
    discard,
    onLeave: () => void navigate({ href: manageBlogsPath }),
    title: "Leave without saving?",
    description:
      "Your unsaved edits will be lost. The published article keeps its current version.",
  });
  /* ----------------------------------------------------------------- render */

  const tagSuggestions = useMemo(
    () => Array.from(new Set([...values.tags, ...COMMON_TAGS])),
    [values.tags],
  );

  const words = wordCount(values.content);
  const errorCount =
    Object.values(errors).filter(Boolean).length + (slugError ? 1 : 0);
  const publishedAt = new Date(blog.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // The address readers can open now: the saved one while an edit is pending.
  const liveSlug = savedSlug;

  return (
    <EditorShell
      // Inside the admin shell the sticky bar belongs under its 3.5rem top bar.
      barStickyClass="top-[calc(3.5rem+1px)]"
      railStickyClass="lg:top-[calc(3.5rem+1px+3.5rem)]"
      onLeave={() => {
        if (!dirty) {
          void navigate({ href: manageBlogsPath });
          return;
        }
        askToLeave();
      }}
      leaveLabel="Articles"
      eyebrow={
        <>
          Admin edit
          {liveSlug && (
            <>
              {" "}
              <a
                href={`/blogs/${liveSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden font-normal underline-offset-4 hover:text-foreground hover:underline sm:inline"
              >
                {blog.title}
              </a>
            </>
          )}
        </>
      }
      status={
        errorCount > 0 ? (
          <span className="font-medium text-danger">
            {errorCount} {errorCount === 1 ? "field needs" : "fields need"}{" "}
            attention
          </span>
        ) : dirty ? (
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-warning-600 dark:text-warning">
            <StatusMark tone="warn" />
            Unsaved changes
            {dirtyLabels.length > 0 && (
              <span className="font-normal text-default-600">
                ({dirtyLabels.join(", ")})
              </span>
            )}
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 text-default-600">
            <StatusMark tone="ok" />
            Live since {publishedAt}
            <span aria-hidden className="text-default-300">
              ·
            </span>
            <span className="tabular-nums">
              {words.toLocaleString()} {words === 1 ? "word" : "words"}
            </span>
          </span>
        )
      }
      actions={
        <>
          <Button
            size="sm"
            variant="bordered"
            startContent={<LuEye className="size-3.5" />}
            onPress={() => setPreviewOpen(true)}
          >
            Preview
          </Button>
          <Button
            size="sm"
            color="primary"
            isDisabled={isPending || coverStatus === "uploading" || !dirty}
            isLoading={isPending}
            onPress={() => save()}
          >
            Save
          </Button>
        </>
      }
      sidebar={
        <PublishingDetails
          idPrefix="editor"
          slug={slug}
          onSlugChange={(value) => {
            setSlug(value);
            setSlugError(undefined);
          }}
          slugError={slugError}
          slugTitle="Address"
          slugHint="The link readers get. Changing it breaks links to the old one, so update anywhere you have shared it."
          categories={categoryList.categories}
          category={values.category}
          onCategoryChange={(value) => update("category", value)}
          categoryError={errors.category}
          categoriesLoading={categoryList.isLoading}
          categoriesError={
            categoryList.isError
              ? categoryList.error?.message || "Categories did not load."
              : undefined
          }
          onRetryCategories={() => void categoryList.refetch()}
          categorySelectedName={categoryName(
            { category: values.category },
            categoryList.categories,
          )}
          tags={values.tags}
          onTagsChange={(next) => update("tags", next)}
          tagInput={tagInput}
          onTagInputChange={setTagInput}
          tagSuggestions={tagSuggestions}
          tagsError={errors.tags}
          onTagsRejected={(_raw, rejected) => {
            if (rejected.length) {
              toast.error("Add up to 8 tags, kept the first 8.", {
                id: "edit-tags-limit",
              });
            }
          }}
          access={values.access}
          onAccessChange={(access) => update("access", access)}
          footer={
            dirty ? (
              <button
                type="button"
                onClick={discard}
                className="mt-5 flex items-center gap-1.5 border-t border-default-200 pt-4 text-[0.8125rem] font-medium text-default-600 transition-colors hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
              >
                <LuRotateCcw aria-hidden className="size-3.5" />
                Discard changes
              </button>
            ) : null
          }
        />
      }
      footer={
        <BottomActions
          note={
            dirty
              ? "Your changes are not live yet."
              : values.access === "public"
                ? "This article is open to everyone, signed in or not."
                : "This article is open to members. Everyone else sees the opening and a sign-in prompt."
          }
          previewHref={
            liveSlug
              ? { href: `/blogs/${liveSlug}`, label: "View live" }
              : undefined
          }
          onPreview={() => setPreviewOpen(true)}
          primary={
            <Button
              color="primary"
              isDisabled={isPending || coverStatus === "uploading" || !dirty}
              isLoading={isPending}
              onPress={() => save()}
            >
              Save changes
            </Button>
          }
        />
      }
    >
      <WritingPane
        titleId="editor-title"
        titleRef={titleRef}
        title={values.title}
        titlePlaceholder="Title of your article"
        titleHint="The address is set in publishing details."
        onTitleChange={(value) => update("title", value)}
        titleError={errors.title}
        onTitleEnter={() => editor?.chain().focus("start").run()}
        descriptionId="edit-description"
        description={values.description}
        onDescriptionChange={(value) => update("description", value)}
        coverLabel={displayedCover ? "Cover image" : undefined}
        cover={
          <CoverUpload
            file={file}
            progress={
              coverStatus === "uploading" ? (coverProgress ?? null) : undefined
            }
            failedMessage={coverFailure}
            onChange={(next) => {
              // Remove sends null, which goes through the same path: only this
              // session's replacement is deleted, never the saved cover.
              if (!next) {
                dropCover();
                setCoverRemoved(false);
                return;
              }
              setCoverRemoved(false);
              void pickCover(next, (previous) => {
                // The saved cover is the article's current image and is not
                // this session's to delete, so only a previous replacement of
                // this session's goes when a newer one lands.
                void deleteCoverAsset(previous.publicId);
              });
            }}
            onRemoveExisting={() => {
              // Remove on a saved cover only hides it: the API keeps the
              // stored image, and the reminder below says so.
              setCoverRemoved(true);
            }}
            // Nothing is uploaded while a save is in flight: the body already
            // names one cover, and a second one would be orphaned by the save.
            canPick={!isPending}
            // A stored cover only goes through the handler below; a replacement
            // of this session's can be cleared while its upload is in flight,
            // because `drop` discards a ticket that is still open.
            existing={coverRemoved ? null : savedCover}
          />
        }
        coverNote={
          coverRemoved ? (
            <p
              className="mt-2 flex items-start gap-1.5 text-xs text-warning-600 dark:text-warning"
              role="status"
            >
              <LuTriangleAlert
                aria-hidden
                className="mt-px size-3.5 shrink-0"
              />
              Removing a cover is not supported yet. This article keeps its
              current image, so choose a new file to replace it instead.
            </p>
          ) : null
        }
        toolbar={<ComposerToolbar editor={editor} />}
        body={
          <div
            onFocusCapture={() => {
              if (errors.content) {
                setErrors((current) => ({ ...current, content: undefined }));
              }
            }}
          >
            <EditorBody editor={editor} invalid={Boolean(errors.content)} />
          </div>
        }
        bodyError={errors.content}
        bodyFooter={
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-default-200 pt-3 text-xs text-default-600">
            <span>
              Readers see the saved version until you save your changes.
            </span>
            <span className="tabular-nums">
              {words.toLocaleString()} {words === 1 ? "word" : "words"}
            </span>
          </div>
        }
      />

      <PreviewModal
        isOpen={previewOpen}
        onOpenChange={setPreviewOpen}
        blog={{
          title: values.title,
          content: values.content,
          tags: values.tags,
          category: categoryName(
            { category: values.category || blog.category },
            categoryList.categories,
          ),
          coverUrl: displayedCover,
          author: blog.author,
          authorName: blog.author?.fullName,
          createdAt: blog.createdAt,
          totalViews: blog.totalViews,
          totalComments: blog.totalComments,
        }}
      />

      {isPending && <SavingOverlay label="Saving your changes…" />}

      {prompt}
    </EditorShell>
  );
};

export default EditArticleScreen;
