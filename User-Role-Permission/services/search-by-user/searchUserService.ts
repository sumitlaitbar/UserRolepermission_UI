
import { BASE_URL } from "@/User-Role-Permission/constants/env";
 interface GetSearchedUsers{
  searchTerm: string;

 }
export const getUsers = async (filters:GetSearchedUsers) => {   

  const url = `${BASE_URL}/api/users`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      searchTerm: filters.searchTerm,
      status:"ACTV",
      pageNumber: 1,
      pageSize: 300,
    }),
  });

  if (!response.ok) {
    throw new Error(`User search failed: ${response.status}`);
  }

  const result = await response.json();

  return result ?? [];
};
