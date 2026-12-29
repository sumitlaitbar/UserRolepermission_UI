
import { NextResponse } from "next/server";
import { filtersOrgUnits, MasterBaseUrlDev } from "@/utilities/constants";

// eslint-disable-next-line @typescript-eslint/naming-convention
export async function POST(request: Request) {
  try {
    const requestBody = await request.json();

    const response = await fetch(`${MasterBaseUrlDev}${filtersOrgUnits}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });

    const responseText = await response.text();
    
    return new Response(responseText, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    
    return NextResponse.json(
      {
        message: "Unable to connect to ERP Organization Unit API",
      },

      { status: 502 }
    );
  }
}
