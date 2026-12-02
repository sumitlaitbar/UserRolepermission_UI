
import { BASE_URL } from "@/User-Role-Permission/constants/env";
 interface SearchParamsProps {
  searchTerm: string;
 }
export const getUsers = async (filters:SearchParamsProps) => {
  const params = new URLSearchParams();

  if (filters.searchTerm) {
    params.append("searchTerm", filters.searchTerm);
  }
   
  const url = `${BASE_URL}/api/users?${params.toString()}`;

  console.log("Calling User Search API:", url);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`User search failed: ${response.status}`);
  }

  const result = await response.json();

  console.log("User Search API Result:", result);

  return result;
};
