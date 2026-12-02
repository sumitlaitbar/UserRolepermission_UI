
import { NextResponse } from "next/server";

// eslint-disable-next-line @typescript-eslint/naming-convention
export async function POST(request: Request) {
  try {
    const requestBody = await request.json();

    const response = await fetch(
      "https://dev-erp-internal-api.ipca.com/erp-master/api/organization-units/filters",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(requestBody),
        cache: "no-store",
      }
    );

    const responseText = await response.text();

    return new Response(responseText, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    console.error("ERP Organization Unit API Error:", error);

    return NextResponse.json(
      {
        message: "Unable to connect to ERP Organization Unit API",
      },
      { status: 500 }
    );
  }
}
