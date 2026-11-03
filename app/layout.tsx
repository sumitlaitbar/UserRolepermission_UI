// export const dynamic = "force-dynamic";

// import "@/lib/Common/globals.css";

// import Toaster from "@/DS-React-Components/DsComponents/DsToaster/DsToaster";
// import { ThemeContextProvider } from "@/DS-React-Components/ThemeProvider/ThemeContext";
// import { ThemeSync } from "@/DS-React-Components/ThemeProvider/ThemeSyncer";

// import { PublicEnvScript } from "next-runtime-env";
// import { openSans } from "@/fonts/sans";

// // import LoginLayout from "@/components/login/loginLayout";
// // import { ConstantsProvider } from "@/lib/Common/constants-generation/ui/utils";
// // import { MetaDataProvider } from "@/context/MetaDataContext";
// // import { getConstants } from "@/lib/Common/constants-generation/api/constants-registry";
// // import ClientBootstrap from "@/lib/Common/logger/browser/ClientBootstrap";
// // import ErrorLogger from "@/lib/Common/logger/browser/error-logger";
// // import { UrlRegistryProvider } from "@/lib/Common/constants-generation/ui/urlContext";
// // import { getPublicUrlRegistry } from "@/lib/Common/constants-generation/api/url-registry";
// // import { ContextMenu } from "@/DS-React-Components/DsComponents/DsContextHolder";

// // eslint-disable-next-line @typescript-eslint/naming-convention
// export default async function RootLayout({
//   children,
// }: Readonly<{
//   children: React.ReactNode;
// }>) {
//   const appConstatns = await getConstants(["JOURNAL_VOUCHER_UI", "COMMON_UI"]);
//   const urlConstatns = await getPublicUrlRegistry();

//   return (
//     <UrlRegistryProvider urls={urlConstatns}>
//       <ConstantsProvider constants={appConstatns}>
//         <MetaDataProvider>
//           <ThemeContextProvider>
//             <ThemeSync>
//               <html lang="en">
//                 <head>
//                   <meta
//                     name="viewport"
//                     content="width=device-width, initial-scale=1, maximum-scale=1, height=device-height"
//                   />
//                   <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
//                   <PublicEnvScript />
//                 </head>

//                 <body className={openSans.variable} style={{ width: "100vw", height: "100vh" }}>
//                   <Toaster
//                     id="global-toaster"
//                     duration={2500}
//                     message={undefined}
//                     type={"success"}
//                     handleClose={function (): void {
//                       throw new Error("Function not implemented.");
//                     }}
//                     position={"top"}
//                   />
//                   <Toaster
//                     id="returnToaster"
//                     duration={2500}
//                     message={undefined}
//                     type={"success"}
//                     handleClose={function (): void {
//                       throw new Error("Function not implemented.");
//                     }}
//                     position={"top"}
//                   />

//                   <ClientBootstrap />
//                   <ErrorLogger />

//                   <LoginLayout>{children}</LoginLayout>

//                   <Toaster
//                     id="errorToaster"
//                     message={undefined}
//                     type={"success"}
//                     handleClose={function (): void {
//                       throw new Error("Function not implemented.");
//                     }}
//                     position={"top"}
//                   />
//                   <Toaster
//                     id="successToaster"
//                     message={undefined}
//                     type={"success"}
//                     handleClose={function (): void {
//                       throw new Error("Function not implemented.");
//                     }}
//                     position={"top"}
//                   />

//                   <ContextMenu id="currency" showArrow={false} />
//                 </body>
//               </html>
//             </ThemeSync>
//           </ThemeContextProvider>
//         </MetaDataProvider>
//       </ConstantsProvider>
//     </UrlRegistryProvider>
//   );
// }

import "@/lib/Common/globals.css";
import { openSans } from "@/User-Role-Permission/fonts/sans";

import { PublicEnvScript } from "next-runtime-env";

// eslint-disable-next-line @typescript-eslint/naming-convention
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <PublicEnvScript />
      </head>

      <body className={openSans.variable}>{children}</body>
    </html>
  );
}
