import { BASE_URL } from "@/User-Role-Permission/constants/env";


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
    try {
        const response = await fetch(`${BASE_URL}/api/Organizations`,{
            method: "GET",
            headers:{
                "Content-Type": "application/json",
            }

        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }


        const data: OrganizationApiResponse[] = await response.json();       
        return data;

        
    }
    catch (error) {
        console.error("Error fetching organizations:", error);
        return [];
    }
}