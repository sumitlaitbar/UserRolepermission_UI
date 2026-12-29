
// import { gatewayFetch } from "@/lib/Common/constants-generation/ui/urlContext";
import {
  OrganizationUnit,
} from "@/types/type";
import { getOrganizationUnits } from "@/utilities/constants";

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

  const filters=
     [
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
    ];

    const requestBody = {
      organizationId: organizationId || 0,
      filters,
      responseLevel: 1,
    };
  
    const response = await fetch(`${getOrganizationUnits}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });


    if (!response.ok) {
      throw new Error(
        `Failed to fetch organization units. Status: ${response.status}`
      );
    }
         
    const data: OrganizationUnitApiResponse = await response.json();
    
    const rawunits = data?.result?.organization?.units ?? [];

    const units: OrganizationUnit[] = rawunits.map((unit)=>({
     organizationUnitId: unit.details?.id ?? 0,
     organizationUnitName: unit.details?.name ?? "",
     organizationUnitType: unit.details?.type ?? "",
     organizationUnitSubType: unit.details?.subType ?? "",
    }))
    .filter((unit)=>Number.isFinite(unit.organizationUnitId) && unit.organizationUnitId > 0);

    return units;
};  
