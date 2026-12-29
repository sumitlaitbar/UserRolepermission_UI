import type { ReactNode } from "react";
import "@/lib/Common/globals.css";

import { openSans } from "@/fonts/sans";
import {
  getConstants,
  getPublicConstants,
} from "@/lib/Common/constants-generation/api/constants-registry";
import { getPublicUrlRegistry } from "@/lib/Common/constants-generation/api/url-registry";
import { ConstantsProvider } from "@/lib/Common/constants-generation/ui/utils";
import { UrlRegistryProvider } from "@/lib/Common/constants-generation/ui/urlContext";
import { ThemeContextProvider } from "@/lib/Elements/DsThemeProvider/DsThemeContext";
import { ThemeSync } from "@/lib/Elements/DsThemeProvider/DsThemeSyncer";

// eslint-disable-next-line @typescript-eslint/naming-convention
export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  // const [constants, urlRegistry] = await Promise.all([
  //   getPublicConstants(["COMMON_UI"]),
  //   getPublicUrlRegistry(),
  // ]);
  const appConstatns = await getConstants(["USER_ROLE_PERMISSION_UI", "COMMON_UI"]);
  const urlConstatns = await getPublicUrlRegistry();

  return (
    <ConstantsProvider constants={appConstatns}>
      <UrlRegistryProvider urls={urlConstatns}>
        <ThemeContextProvider>
          <ThemeSync>
            <html lang="en">
              <head>
                <meta
                  name="viewport"
                  content="width=device-width, initial-scale=1, maximum-scale=1, height=device-height"
                />
                <link rel="icon" type="image/svg+xml" href="/Favicon-ipca.svg" />
              </head>
              <body
                className={openSans.variable}
                style={{ "--font-Open-sans": openSans.style.fontFamily } as React.CSSProperties}
              >
                {children}
              </body>
            </html>
          </ThemeSync>
        </ThemeContextProvider>
      </UrlRegistryProvider>
    </ConstantsProvider>
  );
}
