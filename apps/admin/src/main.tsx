import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { AppProviders } from "@/providers/app-providers";
import { router } from "@/router";
import "@/styles/globals.css";

const container = document.getElementById("root");

if (!container) {
  throw new Error("The admin app has no #root element to mount into.");
}

createRoot(container).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
