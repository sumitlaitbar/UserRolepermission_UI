
import { BASE_URL } from "@/constants/env";
import { getAllUsers } from "@/utilities/constants";
 interface GetSearchedUsers{
  searchTerm: string;
  organizationId: string | number | undefined;
  signal?: AbortSignal;
  roleIds?: (string | number)[];
  appIds?: (string | number)[];


 }
export const getUsers = async (filters:GetSearchedUsers) => {   

  const url = `${BASE_URL}${getAllUsers}`;

  if (!filters.searchTerm || filters.searchTerm.trim().length === 0 && !filters.organizationId) {
    return [];
  }
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },

    signal: filters.signal,

    body: JSON.stringify({
      searchTerm: filters.searchTerm.trim(),
      organizationId: filters.organizationId,
      roleIds: filters.roleIds,
      appIds: filters.appIds,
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
