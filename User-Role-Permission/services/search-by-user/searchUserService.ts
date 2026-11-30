
import { BASE_URL } from "@/User-Role-Permission/constants/env";

export const getUsers = async (searchTerm: string) => {
  const params = new URLSearchParams({
    searchTerm: searchTerm.trim(),
    status: "ACTV",
  });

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
