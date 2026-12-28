import { BASE_URL } from "@/constants/env";
import { getAllOrganizations } from "@/utilities/constants";

export interface OrganizationApiResponse {
    organizationName: string;
    organizationId: number;
    organizationType: string | null;
    status: string | null;
    statusChangeTimestamp: string | null;
    statutoryInfo: string | null;
    legacyInfo: string | null;
}


export const getOrganizations = async():Promise<OrganizationApiResponse[]> => {
    
    const response = await fetch(`${BASE_URL}${getAllOrganizations}`,{
            method: "GET",
            headers:{
                "Content-Type": "application/json",
            }
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data: OrganizationApiResponse[] = await response.json();    

        return data ?? [];
}