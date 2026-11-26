/** Google Identity Services (web) — yields an ID token for `/auth/google/`. */

const GIS_SRC = "https://accounts.google.com/gsi/client";

type GisCredentialResponse = { credential?: string };

type GisId = {
  initialize: (config: {
    client_id: string;
    callback: (response: GisCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    use_fedcm_for_prompt?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: "standard" | "icon";
      theme?: string;
      size?: string;
      text?: string;
      shape?: string;
      width?: number;
      logo_alignment?: "left" | "center";
    }
  ) => void;
  disableAutoSelect?: () => void;
  cancel?: () => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GisId } };
  }
}

export function googleWebClientId(): string {
  return (
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    // Same WEB client as mobile / backend GOOGLE_CLIENT_IDS
    "934145926472-0rdv1pa5u8d904u78tdgq6dgcl2ltsvu.apps.googleusercontent.com"
  );
}

export function isGoogleSignInConfigured(): boolean {
  return Boolean(googleWebClientId());
}

let gisLoad: Promise<GisId> | null = null;

function loadGis(): Promise<GisId> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Sign-In is browser-only"));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }
  if (gisLoad) return gisLoad;

  gisLoad = new Promise<GisId>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SRC}"]`
    );
    const done = () => {
      const id = window.google?.accounts?.id;
      if (id) resolve(id);
      else reject(new Error("Google Sign-In failed to initialize"));
    };
    if (existing) {
      if (window.google?.accounts?.id) done();
      else existing.addEventListener("load", done, { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Could not load Google Sign-In")),
        { once: true }
      );
      return;
    }
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = done;
    script.onerror = () => reject(new Error("Could not load Google Sign-In"));
    document.head.appendChild(script);
  }).catch((err) => {
    gisLoad = null;
    throw err;
  });

  return gisLoad;
}

/**
 * Mount Google's real auth widget invisibly over a custom-looking button.
 * GIS may personalize its own chrome with a Gmail; we hide that and keep a
 * generic "Continue with Google" surface underneath.
 */
export async function mountGoogleSignInButton(
  parent: HTMLElement,
  onCredential: (idToken: string) => void
): Promise<() => void> {
  const id = await loadGis();
  parent.innerHTML = "";

  try {
    id.disableAutoSelect?.();
    id.cancel?.();
  } catch {
    /* ignore */
  }

  id.initialize({
    client_id: googleWebClientId(),
    callback: (response) => {
      const token = response.credential?.trim();
      if (token) onCredential(token);
    },
    auto_select: false,
    cancel_on_tap_outside: true,
    use_fedcm_for_prompt: false,
  });

  const width = Math.min(
    400,
    Math.max(280, Math.floor(parent.clientWidth || parent.parentElement?.clientWidth || 320))
  );

  id.renderButton(parent, {
    type: "standard",
    theme: "outline",
    size: "large",
    text: "continue_with",
    shape: "pill",
    width,
    logo_alignment: "left",
  });

  // Stretch the injected widget so the whole custom button is clickable
  parent.style.position = "absolute";
  parent.style.inset = "0";
  parent.style.width = "100%";
  parent.style.height = "100%";
  parent.style.opacity = "0.001";
  parent.style.overflow = "hidden";
  parent.style.zIndex = "2";
  parent.setAttribute("aria-hidden", "true");

  const frame = parent.firstElementChild as HTMLElement | null;
  if (frame) {
    frame.style.width = "100%";
    frame.style.height = "100%";
    frame.style.margin = "0";
    frame.style.maxWidth = "none";
  }

  const iframes = parent.querySelectorAll("iframe");
  iframes.forEach((iframe) => {
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.style.maxWidth = "none";
  });

  return () => {
    parent.innerHTML = "";
  };
}
