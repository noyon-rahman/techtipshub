import {
  EditorSurface,
  EditorToolbar,
} from "@/components/editor/rich-text-editor";
import type { BlogEditor } from "@/components/editor/rich-text-editor";
import UserAvatar from "@/components/ui/user-avatar";
import type { ICategory, IUser, TArticleAccess } from "@techtipshub/shared";
import {
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
} from "@heroui/react";
import type { ReactNode, RefObject } from "react";
import {
  LuArrowLeft,
  LuCheck,
  LuEye,
  LuExternalLink,
  LuGlobe,
  LuLock,
} from "react-icons/lu";
import ArticleTags from "./article-tags";
import AutoGrowTextarea from "./auto-grow-textarea";
import CategoryPicker from "./category-picker";
import TagInput from "./tag-input";

/**
 * The width of a text column inside an article screen.
 *
 * `max-w-read` (48rem) is the column a published article reads in, so the
 * title, the body and the piece's actions keep that measure. The frame itself
 * is full page width, so the cover and the toolbar run edge to edge with the
 * rest of the panel.
 */
export const MEASURE = "w-full max-w-read";

/**
 * Outer gutters for an article screen. These are the site's, so the page bar
 * and the frame around the piece line up with the shell instead of sitting in
 * a narrower box of their own.
 */
const FRAME_GUTTERS = "px-4 sm:px-6 lg:px-8";

/**
 * A stored timestamp as the article page writes it, or null when there is no
 * usable date to show.
 */
const formatBlogDate = (value?: string | null): string | null => {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

/**
 * The frame an article screen falls back to when there is nothing to edit:
 * a dead end still sits on the page width and gutters.
 */
export const EditorMessageFrame = ({ children }: { children: ReactNode }) => (
  <div className={`mx-auto w-full max-w-page py-10 ${FRAME_GUTTERS}`}>
    <div className="max-w-read space-y-6">{children}</div>
  </div>
);

/**
 * The frame every article screen sits in.
 *
 * The page's own width, holding the piece. The writing column is centred inside
 * it, with the publishing details in a rail beside that column on large screens
 * and directly under the piece below that. The rail is sticky, so the category
 * and tags are never a scroll away while the writer works down a long body.
 *
 * The bar above holds only what is true at any scroll position: how to get out,
 * what state the piece is in, and what to do next.
 */
export const EditorShell = ({
  onLeave,
  leaveLabel,
  eyebrow,
  status,
  actions,
  banner,
  sidebar,
  footer,
  children,
  barStickyClass,
  railStickyClass,
}: {
  onLeave: () => void;
  /** What leaving costs, said plainly: "Articles", "Close". */
  leaveLabel: string;
  /** The line above the status: "Admin: new article", "Admin edit". */
  eyebrow: ReactNode;
  status: ReactNode;
  actions: ReactNode;
  /** Full-width notice above the piece: a recoverable draft, for example. */
  banner?: ReactNode;
  /** Publishing details on wide screens; rendered under the piece below that. */
  sidebar: ReactNode;
  /**
   * Actions under the piece. On phones they render after the publishing
   * details, so the fields the publish button needs come before it.
   */
  footer?: ReactNode;
  children: ReactNode;
  /** Sticky offset under the surrounding shell's header, e.g. the admin bar. */
  barStickyClass?: string;
  /** Sticky offset of the publishing rail under that same header. */
  railStickyClass?: string;
}) => (
  <>
    <PageBar
      onLeave={onLeave}
      leaveLabel={leaveLabel}
      eyebrow={eyebrow}
      status={status}
      actions={actions}
      stickyClass={barStickyClass}
    />

    {/* The rail's sticky range: `top` clears the bar above it. There is
        deliberately no max height and no nested scroll: the panel travels with
        the page and releases at the end of the piece. */}
    <div className={`mx-auto w-full max-w-page pb-24 pt-6 ${FRAME_GUTTERS}`}>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(15rem,18rem)] lg:items-start lg:gap-12 xl:gap-16">
        <div className="min-w-0">
          {banner && <div className="mb-8">{banner}</div>}
          {children}
          <div className="lg:hidden">{sidebar}</div>
          {footer}
        </div>
        <div
          // The rail fits the panel, never forces a scroll of its own. When the
          // panel is taller than the window there is nothing useful to rescue
          // inside a column this narrow: a track over a two-card sidebar is
          // worse than letting the panel run past the fold and travel with the
          // page, which is what a sticky column without a height bound does.
          // `self-start` keeps the grid from stretching it to the piece's
          // height; `items-start` on the row does the same for other browsers.
          className={`hidden self-start lg:block lg:sticky lg:top-[calc(var(--header-height)+3.5rem)] ${
            railStickyClass ?? ""
          }`}
        >
          {sidebar}
        </div>
      </div>
    </div>
  </>
);

/**
 * The bar at the top of an article screen.
 *
 * It sticks under the admin top bar and is sized like it. On a wide screen it
 * is one row on the page's axis: the way out, the state of the piece, the next
 * step. On a narrow one that row has no width to share, so it becomes three
 * bands, each the full width: the way out on its own line, the state whole
 * beneath it, then the actions side by side.
 *
 * It deliberately does not blur: the top bar above it already does, and two
 * frosted layers stacked on a writing surface muddy both.
 */
const PageBar = ({
  onLeave,
  leaveLabel,
  eyebrow,
  status,
  actions,
  stickyClass = "top-[var(--header-height)]",
}: {
  onLeave: () => void;
  leaveLabel: string;
  eyebrow: ReactNode;
  status: ReactNode;
  actions: ReactNode;
  stickyClass?: string;
}) => (
  <div
    className={`sticky ${stickyClass} z-30 border-b border-default-200 bg-background`}
  >
    <div
      className={`mx-auto flex w-full max-w-page flex-col gap-y-2 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:py-2 ${FRAME_GUTTERS}`}
    >
      <a
        href="#"
        onClick={(event) => {
          event.preventDefault();
          onLeave();
        }}
        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 self-start rounded-md py-1 pr-2 text-sm font-medium text-default-600 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
      >
        <LuArrowLeft aria-hidden className="size-4" />
        {leaveLabel}
      </a>

      <span
        aria-hidden
        className="hidden h-4 w-px shrink-0 bg-default-200 sm:block"
      />

      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-1 sm:gap-y-0.5">
        <span className="w-full shrink-0 truncate text-[0.8125rem] font-medium text-foreground sm:w-auto">
          {eyebrow}
        </span>
        <span aria-hidden className="hidden text-default-300 sm:inline">
          ·
        </span>
        <div
          role="status"
          aria-live="polite"
          className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.8125rem] text-default-600"
        >
          {status}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
        {actions}
      </div>
    </div>
  </div>
);

/** A label for a field or a quiet section: sentence case, 13px, muted. */
export const SectionLabel = ({ children }: { children: ReactNode }) => (
  <p className="text-[0.8125rem] font-medium text-default-600">{children}</p>
);

interface IWritingPaneProps {
  titleId: string;
  titleRef?: RefObject<HTMLTextAreaElement | null>;
  title: string;
  titlePlaceholder: string;
  onTitleChange: (value: string) => void;
  onTitleEnter?: () => void;
  titleError?: string;
  onTitleFocus?: () => void;
  /** Hint under the title, above the toolbar. */
  titleHint?: string;

  descriptionId?: string;
  description?: string;
  onDescriptionChange?: (value: string) => void;

  cover: ReactNode;
  /** Shown directly under the cover (e.g. "removing a cover is not supported"). */
  coverNote?: ReactNode;
  /** The cover is missing and the writer has been told. */
  coverError?: string;
  /** A label above the cover strip. */
  coverLabel?: string;

  /** The formatting toolbar, at the top of the column it formats. */
  toolbar?: ReactNode;
  body: ReactNode;
  bodyError?: string;
  /** Where a writer starts: the shortcuts hint, the word count. */
  bodyFooter?: ReactNode;
}

/**
 * Cover strip, title, formatting bar and writing surface.
 *
 * The cover opens the page because it is the first thing a reader sees, and it
 * doubles as the author's one way of checking the crop. The title keeps the
 * published scale, so the screen already looks like the result, and the toolbar
 * sits directly above the text it acts on rather than travelling with the
 * scroll position.
 */
export const WritingPane = ({
  titleId,
  titleRef,
  title,
  titlePlaceholder,
  onTitleChange,
  onTitleEnter,
  titleError,
  onTitleFocus,
  titleHint,
  descriptionId,
  description,
  onDescriptionChange,
  cover,
  coverNote,
  coverError,
  coverLabel,
  toolbar,
  body,
  bodyError,
  bodyFooter,
}: IWritingPaneProps) => (
  <div className={`${MEASURE} tth-writing-surface`}>
    {coverLabel && <SectionLabel>{coverLabel}</SectionLabel>}
    <div className={coverLabel ? "mt-2.5" : ""}>{cover}</div>
    {coverError && <FieldError className="mt-1.5">{coverError}</FieldError>}
    {coverNote}

    <div className="mt-6">
      <label htmlFor={titleId} className="sr-only">
        Title
      </label>
      <AutoGrowTextarea
        id={titleId}
        ref={titleRef}
        value={title}
        onChange={onTitleChange}
        onFocus={onTitleFocus}
        onKeyDown={(event) => {
          if (event.key === "Enter" && onTitleEnter) {
            event.preventDefault();
            onTitleEnter();
          }
        }}
        maxLength={140}
        placeholder={titlePlaceholder}
        aria-invalid={Boolean(titleError)}
        aria-describedby={titleError ? `${titleId}-error` : undefined}
        className={`${TITLE_CLASS} ${
          titleError ? "rounded-md ring-1 ring-danger" : ""
        }`}
      />
      <div className="mt-1.5 flex items-start justify-between gap-3">
        {titleError ? (
          <FieldError id={`${titleId}-error`}>{titleError}</FieldError>
        ) : (
          <p className="text-[0.8125rem] text-default-600">{titleHint}</p>
        )}
        {/* Quiet until the writer approaches the limit, when it is a fact. */}
        <span
          aria-hidden
          className={`shrink-0 text-xs tabular-nums ${
            title.length > 120
              ? "text-warning-600 dark:text-warning"
              : "text-default-600"
          }`}
        >
          {title.length}/140
        </span>
      </div>
    </div>

    {onDescriptionChange && (
      <div className="mt-4">
        <label htmlFor={descriptionId} className="sr-only">
          Description
        </label>
        <AutoGrowTextarea
          id={descriptionId}
          value={description ?? ""}
          onChange={onDescriptionChange}
          maxLength={300}
          placeholder="Short description for search engines and feed cards (optional)"
          className="w-full bg-transparent font-sans text-base leading-relaxed text-default-700 placeholder:text-default-400 focus-visible:outline-none dark:text-default-600"
        />
        <div className="mt-1 flex justify-end">
          <span
            aria-hidden
            className={`text-xs tabular-nums ${
              (description?.length ?? 0) > 260
                ? "text-warning-600 dark:text-warning"
                : "text-default-400"
            }`}
          >
            {description?.length ?? 0}/300
          </span>
        </div>
      </div>
    )}

    {toolbar && (
      <div className={`${MEASURE} mt-5 border-y border-default-200 py-1`}>
        {toolbar}
      </div>
    )}

    <div className="mt-2">{body}</div>
    {bodyError && <FieldError className="mt-1">{bodyError}</FieldError>}
    {bodyFooter}
  </div>
);

export const TITLE_CLASS =
  "w-full resize-none overflow-hidden rounded-sm bg-transparent font-sans text-3xl font-semibold leading-[1.15] tracking-[-0.02em] text-foreground placeholder:text-default-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-300 sm:text-4xl md:text-[2.75rem]";

/** The body editor, inside the surface the screen supplies. */
export const EditorBody = ({
  editor,
  invalid,
}: {
  editor: BlogEditor;
  invalid?: boolean;
}) => <EditorSurface editor={editor} hasError={invalid} />;

/** The formatting tools, as they sit at the top of the writing column. */
export const ComposerToolbar = ({ editor }: { editor: BlogEditor }) => (
  <EditorToolbar editor={editor} />
);

/** The two settings a writer can give an article, and what each one means. */
export const ARTICLE_ACCESS_OPTIONS = [
  {
    value: "public" as const,
    label: "Everyone",
    hint: "Signed-out visitors read the whole article, and search engines index it.",
    icon: LuGlobe,
  },
  {
    value: "members" as const,
    label: "Members only",
    hint: "Visitors without a session see the opening and a prompt to sign in.",
    icon: LuLock,
  },
];

interface IPublishingDetailsProps {
  idPrefix: string;
  /**
   * `rail` fills the sidebar column; `page` is the same panel under the piece
   * at page width.
   */
  placement?: "rail" | "page";
  /** The stored address, when the screen lets the writer change it. */
  slug?: string;
  /** With `slug`, makes the address its own section above the panel. */
  slugTitle?: string;
  slugPrefix?: string;
  onSlugChange?: (slug: string) => void;
  slugError?: string;
  /** What happens to the address when saved. The admin editor is blunter. */
  slugHint?: string;
  categories: ICategory[];
  category: string;
  onCategoryChange: (category: string) => void;
  categoryError?: string;
  /** The category list is being fetched. */
  categoriesLoading?: boolean;
  /** The category list could not be loaded. */
  categoriesError?: string;
  /** Retry the category list. */
  onRetryCategories?: () => void;
  /**
   * Creates a category for the writer and answers with its id. The admin
   * composer and editor leave it out: admins add topics on the categories
   * screen.
   */
  onCreateCategory?: (name: string) => Promise<string | undefined>;
  /** The name of a selected category the list does not hold yet. */
  categorySelectedName?: string;
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  tagInput: string;
  onTagInputChange: (value: string) => void;
  tagSuggestions: string[];
  tagsError?: string;
  onTagsRejected?: (raw: string, rejected: string[]) => void;
  /** Who can read the article once it is published. */
  access: TArticleAccess;
  onAccessChange: (access: TArticleAccess) => void;
  /** Anything that belongs under the two fields: the summary of choices. */
  footer?: ReactNode;
}

/**
 * Who can read the article, as two tiles with the difference spelled out.
 *
 * A native radio group rather than a switch: the two are the whole decision,
 * both have to be readable before one is picked, and a browser gives the
 * group arrow-key movement and a visible focus ring for free. The radio itself
 * is visually hidden and the label carries the state, so the tile can be read
 * as one object.
 *
 * The selection is drawn as a 2px rule under the chosen tile, the same rule the
 * site uses for a current state everywhere else. No amber and no tinted fill on
 * the tile: the panel already sits on paper, a tint would make one of the two
 * choices look promoted rather than chosen, and amber on paper is 1.9:1, under
 * the 3:1 a state indicator needs. The rule, a weight shift in the label and a
 * check mark are the three signals; the checked radio inside is hidden but
 * still what a screen reader announces.
 */
const AccessField = ({
  idPrefix,
  access,
  onAccessChange,
}: {
  idPrefix: string;
  access: TArticleAccess;
  onAccessChange: (access: TArticleAccess) => void;
}) => (
  <fieldset className="min-w-0">
    <legend className="sr-only">Who can read it</legend>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
      {ARTICLE_ACCESS_OPTIONS.map((option) => {
        const checked = access === option.value;
        const Icon = option.icon;

        return (
          <label
            key={option.value}
            className={`group relative flex cursor-pointer items-start gap-2.5 rounded-[6px] border px-3 pb-3 pt-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-300 ${
              checked
                ? "border-default-300 bg-default-50/70 dark:bg-default-100/5"
                : "border-default-200 hover:border-default-300 hover:bg-default-50 dark:hover:bg-default-100/5"
            }`}
          >
            <input
              type="radio"
              name={`${idPrefix}-access`}
              value={option.value}
              checked={checked}
              onChange={() => onAccessChange(option.value)}
              className="sr-only"
            />
            <Icon
              aria-hidden
              className={`mt-0.5 size-4 shrink-0 ${
                checked ? "text-foreground" : "text-default-600"
              }`}
            />
            <span className="min-w-0 flex-1">
              <span
                className={`flex items-center gap-1.5 text-[0.8125rem] ${
                  checked
                    ? "font-semibold text-foreground"
                    : "font-medium text-default-700"
                }`}
              >
                {option.label}
                {checked && <LuCheck aria-hidden className="size-3.5" />}
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-default-600">
                {option.hint}
              </span>
            </span>
            {/* The current-state rule. Drawn on the tile, not around it.
                  Ink, not the primary fill: amber on paper is 1.9:1 and a state
                  indicator needs 3:1, so the rule is stated in contrast and the
                  choice is also announced by the border, the label weight and
                  the check mark. */}
            <span
              aria-hidden
              className={`absolute inset-x-3 bottom-0 h-0.5 rounded-full transition-colors ${
                checked ? "bg-foreground" : "bg-transparent"
              }`}
            />
          </label>
        );
      })}
    </div>
  </fieldset>
);

/**
 * Category and tags: the rail beside the piece on wide screens, and the panel
 * under it otherwise.
 *
 * Both are required to publish, so neither is hidden behind a disclosure: a
 * writer who has finished the body should not have to discover that two more
 * fields are waiting. They sit in one quiet panel with a hairline rather than
 * floating on the page, because the rail is a separate object from the piece.
 * The caller decides which of the two places it is in, since it knows whether
 * it is rendering the rail or the band under the piece.
 *
 * The panel is a stack of sections, not a form: each one starts with the same
 * label from `.tth-label` and is separated from the next by a hairline and
 * space. That is what keeps it readable at rail width, where four different
 * left edges (heading, label, input, hint) would otherwise pile up in a column
 * 15rem wide. The requirement line says only what is still missing, so a writer
 * who has set both fields sees one sentence, not a summary of their own form.
 */
export const PublishingDetails = ({
  idPrefix,
  placement = "page",
  slug,
  slugTitle,
  slugPrefix,
  onSlugChange,
  slugError,
  slugHint = "Lowercase letters, numbers and hyphens. Changing it moves the article.",
  categories,
  category,
  onCategoryChange,
  categoryError,
  categoriesLoading = false,
  categoriesError,
  onRetryCategories,
  onCreateCategory,
  categorySelectedName,
  tags,
  onTagsChange,
  tagInput,
  onTagInputChange,
  tagSuggestions,
  tagsError,
  onTagsRejected,
  access,
  onAccessChange,
  footer,
}: IPublishingDetailsProps) => {
  // A list of what is still missing, so the line never describes work already
  // done. Empty means the piece can be published.
  const missing = [
    !category ? "a category" : null,
    !tags.length ? "tags" : null,
  ].filter(Boolean) as string[];

  const requirement = missing.length
    ? `Still needed to publish: ${missing.join(" and ")}.`
    : null;

  const address = onSlugChange ? (
    <div>
      {/* With `slugTitle` the heading above already names the field, so the
          label is only there for the input's own accessibility. */}
      <label
        htmlFor={`${idPrefix}-slug`}
        className={`tth-label mb-2.5 block ${slugTitle ? "sr-only" : ""}`}
      >
        {slugTitle ?? "Address"}
      </label>
      <Input
        id={`${idPrefix}-slug`}
        aria-label="Article address"
        value={slug ?? ""}
        onValueChange={onSlugChange}
        variant="bordered"
        radius="sm"
        size="sm"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck="false"
        startContent={
          <span className="shrink-0 text-sm text-default-600">
            {slugPrefix ?? "/blogs/"}
          </span>
        }
        isInvalid={Boolean(slugError)}
        errorMessage={slugError}
        classNames={{ inputWrapper: "min-h-10" }}
      />
      {!slugError && (
        <p className="mt-1.5 text-xs leading-relaxed text-default-600">
          {slugHint}
        </p>
      )}
    </div>
  ) : null;

  /** One labelled section; the hairline above it is what separates the stack. */
  const section = (id: string, title: string, body: ReactNode) => (
    <section
      aria-labelledby={`${idPrefix}-${id}`}
      className="mt-5 border-t border-default-200 pt-5"
    >
      <h3 id={`${idPrefix}-${id}`} className="tth-label mb-2.5">
        {title}
      </h3>
      {body}
    </section>
  );

  // The address belongs to the stack when the panel owns it, so it uses the
  // same hairline and spacing as every other section. When the screen gives it
  // its own heading above the panel, it is that screen's block, not this one.
  const addressSection =
    address && !slugTitle ? section("address", "Address", address) : null;

  // The panel in the rail: a card surface with a hairline border. White on
  // paper in light theme, `content-1` on charcoal in dark. The border is the
  // faint variant (`default-200`) rather than `default-300`: the fill is
  // already doing the separating, and the line should only close the edge.
  const cardSurface =
    "lg:bg-white lg:dark:bg-content-1 lg:rounded-[12px] lg:border lg:border-t lg:border-default-200 lg:px-5 lg:py-5";

  const details = (
    <aside
      aria-labelledby={`${idPrefix}-details-title`}
      // Below `lg` the panel is a band under the piece, so it opens with the
      // rule that separates it. From `lg` it is a card in the rail, and the
      // band's top rule is replaced by the card's own edge.
      className={`border-t border-default-200 pt-6 ${cardSurface} ${
        placement === "rail" ? "" : "mt-14"
      }`}
    >
      <h2
        id={`${idPrefix}-details-title`}
        className="text-sm font-semibold text-foreground"
      >
        Publishing details
      </h2>
      {requirement && (
        <p className="mt-1 text-xs leading-relaxed text-default-600">
          {requirement}
        </p>
      )}

      {addressSection}

      {section(
        "category",
        "Category",
        <CategoryPicker
          id={`${idPrefix}-category`}
          categories={categories}
          value={category}
          onChange={onCategoryChange}
          isLoading={categoriesLoading}
          error={categoriesError}
          onRetry={onRetryCategories}
          isInvalid={Boolean(categoryError)}
          errorMessage={categoryError}
          onCreate={onCreateCategory}
          selectedName={categorySelectedName}
        />,
      )}

      {section(
        "tags",
        "Tags",
        <>
          <TagInput
            id={`${idPrefix}-tags`}
            tags={tags}
            onChange={onTagsChange}
            input={tagInput}
            onInputChange={onTagInputChange}
            suggestions={tagSuggestions}
            invalid={Boolean(tagsError)}
            onTagsRejected={onTagsRejected}
          />
          {tagsError ? (
            <FieldError className="mt-1.5">{tagsError}</FieldError>
          ) : (
            <p className="mt-1.5 text-xs leading-relaxed text-default-600">
              Up to 8, separated by commas.
            </p>
          )}
        </>,
      )}

      {section(
        "access",
        "Who can read it",
        <AccessField
          idPrefix={idPrefix}
          access={access}
          onAccessChange={onAccessChange}
        />,
      )}

      {footer}
    </aside>
  );

  // An address that lives in its own section, with its own heading, reads as
  // the change it is: a different URL for something already published. It
  // takes the panel surface too, so the rail is two matching blocks rather
  // than a bare block over a card.
  if (!slugTitle) return details;

  return (
    <div className="space-y-5">
      <section
        aria-labelledby={`${idPrefix}-address-title`}
        className={`border-t border-default-200 pt-6 ${cardSurface}`}
      >
        <h2
          id={`${idPrefix}-address-title`}
          className="text-sm font-semibold text-foreground"
        >
          {slugTitle}
        </h2>
        <div className="mt-3">{address}</div>
      </section>
      {details}
    </div>
  );
};

/**
 * The actions under the piece, for a writer who has just finished it.
 *
 * They repeat the bar on purpose: after a long article the next step should be
 * where the eye already is, not a scroll back to the top.
 */
export const BottomActions = ({
  note,
  previewHref,
  onPreview,
  primary,
}: {
  note: ReactNode;
  previewHref?: { href: string; label: string };
  onPreview: () => void;
  primary: ReactNode;
}) => (
  <div
    className={`${MEASURE} mt-12 flex flex-col gap-4 border-t border-default-200 pt-5`}
  >
    {/* The actions come first: they are the next step, and they are what the
        eye is looking for after finishing a piece. The note follows as one
        sentence per meaning, so a longer line (members only says more than
        everyone does) never turns into a paragraph crammed above the buttons. */}
    <div className="flex flex-wrap items-center gap-2">
      {previewHref && (
        <Button
          as="a"
          href={previewHref.href}
          target="_blank"
          rel="noopener noreferrer"
          variant="light"
          startContent={<LuExternalLink className="size-4" />}
        >
          {previewHref.label}
        </Button>
      )}
      <Button
        variant="bordered"
        startContent={<LuEye className="size-4" />}
        onPress={onPreview}
      >
        Preview
      </Button>
      {primary}
    </div>
    <p className="text-sm leading-relaxed text-default-600">{note}</p>
  </div>
);

export const COMMON_TAGS = [
  "javascript",
  "typescript",
  "react",
  "nextjs",
  "nodejs",
  "css",
  "tailwindcss",
  "mongodb",
  "express",
  "tutorial",
  "beginners",
  "webdev",
];

export const FieldError = ({
  children,
  id,
  className = "",
}: {
  children: ReactNode;
  id?: string;
  className?: string;
}) => (
  <p id={id} role="alert" className={`text-xs text-danger ${className}`}>
    {children}
  </p>
);

/**
 * A state word with a mark.
 *
 * The mark only exists where the word is about state that matters (unsaved,
 * saved, failed); there is no dot on a heading, and nothing pulses.
 */
export const StatusMark = ({ tone }: { tone: "ok" | "warn" | "error" }) => (
  <span
    aria-hidden
    className={`size-2 shrink-0 rounded-full ${
      tone === "ok"
        ? "bg-success"
        : tone === "warn"
          ? "bg-warning"
          : "bg-danger"
    }`}
  />
);

/** Shown while a save is in flight, over the page rather than in place of it. */
export const SavingOverlay = ({ label }: { label: string }) => (
  <div className="fixed inset-0 z-[1111] flex items-center justify-center bg-background/70">
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-[10px] border border-default-200 bg-content1 px-4 py-3 text-sm"
    >
      <Spinner size="sm" />
      {label}
    </div>
  </div>
);

/**
 * The article's reading time, at the pace the published page uses.
 */
const readingMinutes = (html: string) => {
  const words = html
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return words ? Math.max(1, Math.round(words / 220)) : null;
};

/**
 * How the piece will read, in the article page's own typography.
 *
 * The header is the published one, in its order and its type: the category
 * pill, the title in the article face, the metadata line, the cover at its
 * published height, then the body inside the article styles. The numbers come
 * from the blog being edited, and the composer shows none, because a draft has
 * none yet. Both screens preview from here with the same fields, so what an
 * author checks in the composer is what they check in the editor.
 */
export const PreviewModal = ({
  isOpen,
  onOpenChange,
  blog,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  blog: {
    title: string;
    content: string;
    tags: string[];
    /** The category's name, already resolved by the screen. */
    category?: string;
    coverUrl?: string | null;
    authorName?: string;
    author?: Partial<IUser>;
    createdAt?: string;
    totalViews?: number;
    totalComments?: number;
  };
}) => {
  const minutes = readingMinutes(blog.content);
  const date = formatBlogDate(blog.createdAt);

  return (
    <Modal
      scrollBehavior="inside"
      placement="top"
      size="full"
      classNames={{
        base: "mt-[var(--header-height)] h-[calc(100dvh-var(--header-height))] max-h-[calc(100dvh-var(--header-height))] overflow-hidden rounded-none rounded-b-[14px]",
      }}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-default-200 text-[0.8125rem] font-medium text-default-600">
              <LuEye aria-hidden className="size-4" />
              Preview
              <span aria-hidden className="text-default-300">
                ·
              </span>
              <span className="font-normal text-default-600">
                Readers will not see this until it is saved.
              </span>
            </ModalHeader>
            <ModalBody className={`py-8 ${FRAME_GUTTERS}`}>
              <article className="mx-auto w-full max-w-read">
                <header>
                  {blog.category && (
                    <p>
                      <span className="tth-label text-primary-accessible">
                        {blog.category}
                      </span>
                    </p>
                  )}

                  <h1 className="mt-2 text-pretty font-[family-name:var(--type-editorial)] text-[1.9rem] font-semibold leading-[1.1] tracking-[-0.015em] sm:text-[2.4rem] lg:text-[2.75rem]">
                    {blog.title.trim() || "Untitled"}
                  </h1>

                  <div className="mt-7 border-y border-default/60 py-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          className="size-10 shrink-0"
                          src={blog.author?.profilePicture}
                          name={blog.author?.fullName ?? blog.authorName}
                          showFallback
                        />

                        <div className="min-w-0">
                          <p className="truncate font-sans text-sm font-semibold leading-5">
                            {blog.author?.fullName ?? blog.authorName ?? "You"}
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-default-600">
                            {blog.author?.username && (
                              <span>@{blog.author.username}</span>
                            )}
                            {date && (
                              <>
                                {blog.author?.username && (
                                  <span
                                    aria-hidden
                                    className="text-default-300"
                                  >
                                    ·
                                  </span>
                                )}
                                <time
                                  dateTime={blog.createdAt}
                                  className="whitespace-nowrap"
                                >
                                  {date}
                                </time>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-default-600">
                      {minutes !== null && (
                        <span className="whitespace-nowrap">
                          {minutes} min read
                        </span>
                      )}

                      {typeof blog.totalViews === "number" && (
                        <span className="tabular-nums">
                          {blog.totalViews.toLocaleString()}{" "}
                          {blog.totalViews === 1 ? "view" : "views"}
                        </span>
                      )}

                      {typeof blog.totalComments === "number" && (
                        <span className="tabular-nums">
                          {blog.totalComments.toLocaleString()}{" "}
                          {blog.totalComments === 1 ? "comment" : "comments"}
                        </span>
                      )}
                    </div>
                  </div>
                </header>

                {blog.coverUrl && (
                  <figure className="mt-8">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-[10px] border border-default/60 bg-default-100 sm:aspect-[2/1]">
                      <img
                        src={blog.coverUrl}
                        alt=""
                        className="absolute inset-0 size-full object-cover"
                      />
                    </div>
                  </figure>
                )}

                <div className="tth-article mt-10">
                  {blog.content ? (
                    <div dangerouslySetInnerHTML={{ __html: blog.content }} />
                  ) : (
                    <p className="text-default-600">
                      Nothing written yet. The body appears here as readers will
                      see it.
                    </p>
                  )}
                </div>

                <ArticleTags tags={blog.tags} />
              </article>
            </ModalBody>
            <ModalFooter className="border-t border-default-200">
              <p className="mr-auto hidden text-xs text-default-600 sm:block">
                The article page adds sharing, votes and comments under the
                body.
              </p>
              <Button variant="light" onPress={onClose}>
                Close preview
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
};

/**
 * The blog's category as a name, for the preview.
 *
 * The API returns the category populated on most reads, but an id on some, so
 * both are accepted: an id is resolved against the loaded list rather than
 * printed to the writer, and an unknown one shows nothing at all.
 */
export const categoryName = (
  blog: { category?: ICategory | string | null },
  categories: { id?: string; _id?: string; name: string }[],
) => {
  const stored = (item: { id?: string; _id?: string; name: string }) => ({
    name: item.name,
    id: item.id ?? item._id ?? "",
  });

  const value = blog.category;
  if (!value) return undefined;
  if (typeof value === "string") {
    return (
      categories.map(stored).find((item) => item.id === value)?.name ??
      undefined
    );
  }
  return (
    value.name ||
    categories.map(stored).find((item) => item.id === value._id)?.name
  );
};
