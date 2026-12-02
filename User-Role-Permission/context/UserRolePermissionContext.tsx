"use client";

import React, { createContext, SetStateAction, useContext, useMemo, useState } from "react";
import { OrganizationUnit, User } from "../types/type";
import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

interface UserRolePermissionContextType {
  organizationOptions: DsSelectOption[];
  selectedOrganization: DsSelectOption | undefined;

  roleOptions: DsSelectOption[];
  selectedRoles: DsSelectOption[];

  appOptions: DsSelectOption[];
  selectedApps: DsSelectOption[];

  // searchUserOptions: datalistOptions[];
  // selectSearchedUsers: datalistOptions[];
  searchedUsers: string;

  users: User[];

  refreshKey: number; // Add refreshKey to the context

  page: number;
  pageSize: number;
  totalCount: number;

  isLoading: boolean;
  isSaving: boolean;
  errorMessage: string;

  selectedEditUserId: number | null;

  organizationUnits: OrganizationUnit[];
}

interface UserRolePermissionActionContextType {
  setOrganizationOptions: React.Dispatch<React.SetStateAction<DsSelectOption[]>>;
  setSelectedOrganization: React.Dispatch<React.SetStateAction<DsSelectOption | undefined>>;

  setRoleOptions: React.Dispatch<React.SetStateAction<DsSelectOption[]>>;
  setSelectedRoles: React.Dispatch<React.SetStateAction<DsSelectOption[]>>;

  setAppOptions: React.Dispatch<React.SetStateAction<DsSelectOption[]>>;
  setSelectedApps: React.Dispatch<React.SetStateAction<DsSelectOption[]>>;

  // setSearchUserOptions: React.Dispatch<React.SetStateAction<datalistOptions[]>>;
  // setSelectSearchedUsers: React.Dispatch<React.SetStateAction<datalistOptions[]>>;
  setSearchedUsers: React.Dispatch<SetStateAction<string>>;

  setUsers: React.Dispatch<React.SetStateAction<User[]>>;

  setRefreshKey: React.Dispatch<React.SetStateAction<number>>; // Add setRefreshKey to the action context

  setPage: React.Dispatch<React.SetStateAction<number>>;
  setPageSize: React.Dispatch<React.SetStateAction<number>>;
  setTotalCount: React.Dispatch<React.SetStateAction<number>>;

  setIsLoading: React.Dispatch<SetStateAction<boolean>>;
  setIsSaving: React.Dispatch<SetStateAction<boolean>>;
  setErrorMessage: React.Dispatch<SetStateAction<string>>;

  setSelectedEditUserId: React.Dispatch<React.SetStateAction<number | null>>;

  setOrganizationUnits: React.Dispatch<React.SetStateAction<OrganizationUnit[]>>;
}

export const UserRolePermissionContext = createContext<UserRolePermissionContextType | undefined>(
  undefined
);

export const UserRolePermissionActionContext = createContext<
  UserRolePermissionActionContextType | undefined
>(undefined);

export const UserRolePermissionContextProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  // Organization states
  const [organizationOptions, setOrganizationOptions] = useState<DsSelectOption[]>([]);
  const [selectedOrganization, setSelectedOrganization] = useState<DsSelectOption | undefined>(
    undefined
  );

  // Role states
  const [roleOptions, setRoleOptions] = useState<DsSelectOption[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<DsSelectOption[]>([]);

  // App states
  const [appOptions, setAppOptions] = useState<DsSelectOption[]>([]);
  const [selectedApps, setSelectedApps] = useState<DsSelectOption[]>([]);

  // User search states
  // const [searchUserOptions, setSearchUserOptions] = useState<datalistOptions[]>([]);
  // const [selectSearchedUsers, setSelectSearchedUsers] = useState<datalistOptions[]>([]);

  const [searchedUsers, setSearchedUsers] = useState("");

  // fetch users
  const [users, setUsers] = useState<User[]>([]);

  // For pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [totalCount, setTotalCount] = useState(0);

  // edit userpopup
  const [selectedEditUserId, setSelectedEditUserId] = useState<number | null>(null);

  // Store all Organization Units
  const [organizationUnits, setOrganizationUnits] = useState<OrganizationUnit[]>([]);
  // for Loading
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const [refreshKey, setRefreshKey] = useState(0); // Refresh key state to trigger re-rendering of UserData component

  // State values
  const value = useMemo(
    () => ({
      organizationOptions,
      selectedOrganization,
      roleOptions,
      selectedRoles,
      appOptions,
      selectedApps,
      // searchUserOptions,
      // selectSearchedUsers,

      searchedUsers,
      users,
      refreshKey, // Include refreshKey in the context value

      page,
      pageSize,
      totalCount,
      isLoading,
      isSaving,
      errorMessage,

      selectedEditUserId,

      organizationUnits,
    }),
    [
      organizationOptions,
      selectedOrganization,
      roleOptions,
      selectedRoles,
      appOptions,
      selectedApps,
      // searchUserOptions,
      // selectSearchedUsers,

      searchedUsers,
      users,
      refreshKey, // Include refreshKey in the dependency array

      page,
      pageSize,
      totalCount,
      isLoading,
      isSaving,
      errorMessage,

      selectedEditUserId,

      organizationUnits,
    ]
  );

  // State update functions
  const actions = useMemo(
    () => ({
      setOrganizationOptions,
      setSelectedOrganization,
      setRoleOptions,
      setSelectedRoles,
      setAppOptions,
      setSelectedApps,
      // setSearchUserOptions,
      // setSelectSearchedUsers,

      setSearchedUsers,
      setUsers,

      setRefreshKey, // Include setRefreshKey in the action context

      setPage,
      setPageSize,
      setTotalCount,

      setIsLoading,
      setIsSaving,
      setErrorMessage,

      setSelectedEditUserId,

      setOrganizationUnits,
    }),

    [
      setOrganizationOptions,
      setSelectedOrganization,
      setRoleOptions,
      setSelectedRoles,
      setAppOptions,
      setSelectedApps,
      // setSearchUserOptions,
      // setSelectSearchedUsers,

      setSearchedUsers,
      setUsers,

      setRefreshKey, // Include setRefreshKey in the dependency array

      setPage,
      setPageSize,
      setTotalCount,

      setIsLoading,
      setIsSaving,
      setErrorMessage,

      setSelectedEditUserId,

      setOrganizationUnits,
    ]
  );

  return (
    <UserRolePermissionContext.Provider value={value}>
      <UserRolePermissionActionContext.Provider value={actions}>
        {children}
      </UserRolePermissionActionContext.Provider>
    </UserRolePermissionContext.Provider>
  );
};

// Custom Context Hook
export const useUserRolePermissionContext = () => {
  const context = useContext(UserRolePermissionContext);
  const ActionContext = useContext(UserRolePermissionActionContext);

  if (!context || !ActionContext) {
    throw new Error(
      "useUserRolePermissionContext must be used within a UserRolePermissionContextProvider"
    );
  }

  return {
    context,
    ActionContext,
  };
};
