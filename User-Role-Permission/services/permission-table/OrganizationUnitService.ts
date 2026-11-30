
import {
  OrganizationUnit,
} from "@/User-Role-Permission/types/type";

interface OrganizationUnitApiItem {
  details?: {
    id?: number;
    name?: string;
    type?: string;
    subType?: string | null;
  };
}

interface OrganizationUnitApiResponse {
  result?: {
    organization?: {
      units?: OrganizationUnitApiItem[];
    };
  };
}

export const getOrganizationUnit = async (
  organizationId: number
): Promise<OrganizationUnit[]> => {
  const url = "/api/organization-units";

  const requestBody = {
    OrganizationId: organizationId,
    Filters: [
      {
        FilterBy: "ORGANIZATION_UNIT_TYPE",
        FilterValue: "DEPOT",
      },
      {
        FilterBy: "ORGANIZATION_UNIT_TYPE",
        FilterValue: "WAREHOUSE",
      },
      {
        FilterBy: "ORGANIZATION_UNIT_TYPE",
        FilterValue: "FACTORY",
      },
    ],
    ResponseLevel: 1,
  };

  try {
    console.log("Organization Unit URL:", url);
    console.log("Organization ID:", organizationId);
    console.log("Request Body:", requestBody);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });

    const responseText = await response.text();

    console.log("Response Status:", response.status);
    console.log("Response Body:", responseText);

    if (!response.ok) {
      throw new Error(
        `Organization Unit API failed: ${response.status} - ${responseText}`
      );
    }

    const data: OrganizationUnitApiResponse = JSON.parse(responseText);

    const rawUnits = data.result?.organization?.units ?? [];

    // Convert ERP response into the frontend OrganizationUnit format.
    const units: OrganizationUnit[] = rawUnits
      .map((unit) => ({
        organizationUnitId: Number(unit.details?.id),
        organizationUnitName: unit.details?.name ?? "",
        organizationUnitType: unit.details?.type ?? "",
        organizationUnitSubType: unit.details?.subType ?? "",
      }))
      .filter(
        (unit) =>
          isFinite(unit.organizationUnitId) &&
          unit.organizationUnitId > 0
      );

    console.log("Mapped Organization Units:", units);

    return units;
  } catch (error) {
    console.error("Organization Unit API Error:", error);
    throw error;
  }
};
