
"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  Dispatch,
  MutableRefObject,
  SetStateAction,
} from "react";

import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import { getAllusers } from "@/User-Role-Permission/services/permission-table/UserDataService";

import { mapUsersToOptions } from "@/User-Role-Permission/utils/add-user/addUserRole.helpers";

import {
  SEARCH_DEBOUNCE,
  SEARCH_MIN_LENGTH,
  USER_PAGE_SIZE,
} from "@/User-Role-Permission/constants/addUserConstant";

import { getUsers } from "@/User-Role-Permission/services/search-by-user/searchUserService";

import type { UserCache } from "@/User-Role-Permission/types/add-user/addUserRole.types";

import {
  getUserRoles,
  updateUserRoles,
} from "@/User-Role-Permission/services/user-role-permission-popup/edit-user/edituserService";

import type { UserRoleApiResponse } from "@/User-Role-Permission/types/type";

import type {
  UpdateUserRoleRequest,
  UpdateUserRoleAssignmentRequest,
} from "@/User-Role-Permission/types/edit-user/editUserRole.types";


const useCopyFrom = (
  selectedOrganizationId: number | undefined,
  onClose: () => void
) => {

  // --------------------------------------------------
  // Dropdown options and selected users
  // --------------------------------------------------

  const [copyFromUserOption, setCopyFromUserOption] =
    useState<DsSelectOption[]>([]);

  const [selectedCopyFromUsers, setSelectedCopyFromUsers] =
    useState<DsSelectOption | undefined>();

  const [copyToUserOption, setCopyToUserOption] =
    useState<DsSelectOption[]>([]);

  const [selectedCopyToUsers, setSelectedCopyToUsers] =
    useState<DsSelectOption | undefined>();


  // --------------------------------------------------
  // Users cache
  // --------------------------------------------------

  const usersCache = useRef<UserCache | null>(null);


  // --------------------------------------------------
  // Search timers and request IDs
  // --------------------------------------------------

  const fromTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fromRequestId = useRef(0);

  const toRequestId = useRef(0);


  // --------------------------------------------------
  // Copy state
  // --------------------------------------------------

  const [copySourceAssignment, setCopySourceAssignment] =
    useState<UserRoleApiResponse[]>([]);

  const [isCopying, setIsCopying] = useState(false);


  // --------------------------------------------------
  // Fetch initial users
  // --------------------------------------------------

  const fetchAllUsers = useCallback(async () => {

    if (selectedOrganizationId === undefined) return;

    try {

      const response = await getAllusers({
        pageNumber: 1,
        pageSize: USER_PAGE_SIZE,
        status: "ACTV",
      });

      const options = mapUsersToOptions(response.items ?? []);

      usersCache.current = {
        options,
      };

      setCopyFromUserOption(options);

      setCopyToUserOption(options);

    } catch (error) {

      console.error("Failed to fetch users:", error);

      setCopyFromUserOption([]);

      setCopyToUserOption([]);

      setSelectedCopyFromUsers(undefined);

      setSelectedCopyToUsers(undefined);

    }

  }, [selectedOrganizationId]);


  // --------------------------------------------------
  // Common search function
  // --------------------------------------------------

  const searchUsers = useCallback(
    async (
      searchTerm: string,
      requestId: number,
      currentRequestId: MutableRefObject<number>,
      setOptions: Dispatch<SetStateAction<DsSelectOption[]>>
    ) => {

      try {

        const response = await getUsers({
          searchTerm,
        });

        // Ignore outdated API responses.
        if (requestId !== currentRequestId.current) return;

        const options = mapUsersToOptions(response.items ?? []);

        setOptions(options);

      } catch (error) {

        if (requestId === currentRequestId.current) {

          console.error("User search failed:", error);

          setOptions([]);

        }

      }

    },
    []
  );


  // --------------------------------------------------
  // FROM dropdown search
  // --------------------------------------------------

  const handleCopyFromSearch = useCallback(
    (e: FormEvent<HTMLElement>) => {

      const searchTerm = (
        e.target as HTMLInputElement
      ).value.trim();

      if (fromTimer.current) {
        clearTimeout(fromTimer.current);
      }

      const requestId = ++fromRequestId.current;

      if (searchTerm.length < SEARCH_MIN_LENGTH) {

        setCopyFromUserOption(
          usersCache.current?.options ?? []
        );

        return;
      }

      fromTimer.current = setTimeout(() => {

        searchUsers(
          searchTerm,
          requestId,
          fromRequestId,
          setCopyFromUserOption
        );

      }, SEARCH_DEBOUNCE);

    },
    [searchUsers]
  );


  // --------------------------------------------------
  // TO dropdown search
  // --------------------------------------------------

  const handleCopyToSearch = useCallback(
    (e: FormEvent<HTMLElement>) => {

      const searchTerm = (
        e.target as HTMLInputElement
      ).value.trim();

      if (toTimer.current) {
        clearTimeout(toTimer.current);
      }

      const requestId = ++toRequestId.current;

      if (searchTerm.length < SEARCH_MIN_LENGTH) {

        setCopyToUserOption(
          usersCache.current?.options ?? []
        );

        return;
      }

      toTimer.current = setTimeout(() => {

        searchUsers(
          searchTerm,
          requestId,
          toRequestId,
          setCopyToUserOption
        );

      }, SEARCH_DEBOUNCE);

    },
    [searchUsers]
  );


  // --------------------------------------------------
  // Clear pending searches on unmount
  // --------------------------------------------------

  useEffect(() => {

    return () => {

      if (fromTimer.current) {
        clearTimeout(fromTimer.current);
      }

      if (toTimer.current) {
        clearTimeout(toTimer.current);
      }

      fromRequestId.current++;

      toRequestId.current++;

    };

  }, []);


  // --------------------------------------------------
  // Fetch ALL source user's assignments when FROM changes
  // --------------------------------------------------

  const sourceUserId = Number(selectedCopyFromUsers?.value);

  const sourceUserAssignedRoles = useCallback(async () => {

    if (!Number.isFinite(sourceUserId) || sourceUserId <= 0) {

      setCopySourceAssignment([]);

      return;
    }

    try {

      const userRoles: UserRoleApiResponse[] =  await getUserRoles(sourceUserId);

      // Keep ALL records. Do not filter by status.
      setCopySourceAssignment(userRoles ?? []);

      console.log("All source user assignments:", userRoles);

    } catch (error) {

      console.error(
        "Failed to fetch source user roles:",
        error
      );

      setCopySourceAssignment([]);

    }

  }, [sourceUserId]);


  useEffect(() => {

    sourceUserAssignedRoles();

  }, [sourceUserAssignedRoles]);


  // --------------------------------------------------
  // COPY FROM: Main function
  // --------------------------------------------------

  const handleCopy = useCallback(async (): Promise<boolean> => {

    const sourceUserId = Number(selectedCopyFromUsers?.value);

    const destinationUserId = Number(selectedCopyToUsers?.value);

    // Validate selected users.
    if (
      !Number.isFinite(sourceUserId) ||
      sourceUserId <= 0 ||
      !Number.isFinite(destinationUserId) ||
      destinationUserId <= 0
    ) {

      return false;
    }

    // Source and destination must be different.
    if (sourceUserId === destinationUserId) {
      return false;
    }

    try {

      setIsCopying(true);

      // STEP 1: Fetch ALL source user assignments.
      // No ACTV / INACT filtering.

      const sourceAssignments: UserRoleApiResponse[] =  await getUserRoles(sourceUserId);


      // Keep source assignment state updated.
      setCopySourceAssignment(sourceAssignments ?? []);


      if (!sourceAssignments || sourceAssignments.length === 0) {

        console.warn("Source user has no role assignments.");

        return false;
      }


      // STEP 2: Get unique RoleIds from ALL source records.

      const roleIdsToSync = [
        ...new Set(
          sourceAssignments.map(
            (item) => Number(item.roleId)
          )
        ),
      ].filter(
        (roleId) =>
          Number.isInteger(roleId) && roleId > 0
      );


      if (roleIdsToSync.length === 0) {

        console.warn("No valid RoleIds found in source assignments.");

        return false;
      }


      // STEP 3: Build assignments from ALL source records.
      // Ignore source status.
      // One assignment per RoleId + OrganizationUnitId.

      const assignments: UpdateUserRoleAssignmentRequest[] = [];

      const addedKeys = new Set<string>();


      sourceAssignments.forEach((source) => {

        const roleId = Number(source.roleId);

        const organizationUnitId =
          Number(source.organizationUnitId);


        if (
          !Number.isInteger(roleId) ||
          roleId <= 0 ||
          !Number.isInteger(organizationUnitId) ||
          organizationUnitId <= 0
        ) {
          return;
        }


        const key = `${roleId}:${organizationUnitId}`;


        // Prevent duplicate RoleId + Location combinations.
        if (addedKeys.has(key)) return;

        addedKeys.add(key);


        assignments.push({
          userRoleId: null,
          roleId,
          organizationUnitId,
          // Copy flags from source.
          isDefault: Number(source.isDefault) === 1,

          isProfileVisible:
            Number(source.isProfileVisible) === 1,

        });

      });


      if (assignments.length === 0) {

        console.warn("No valid assignments found.");

        return false;
      }


      // STEP 4: Prepare PATCH payload.

      const payload: UpdateUserRoleRequest = {
        userId: destinationUserId,
        roleIdsToSync,
        assignments,

      };


      

      console.log(
        "Source user assignments:",
        sourceAssignments
      );

      console.log(
        "Copy From PATCH payload:",
        payload
      );


      // STEP 5: Call existing PATCH API.

      const response = await updateUserRoles(
        destinationUserId,
        payload
      );


      console.log(
        "Copy From PATCH response:",
        response
      );


      if (!response.success) {

        throw new Error(
          response.message || "Unable to copy user roles."
        );

      }
      return true;

    } catch (error) {

      console.error("Copy From failed:", error);

      return false;

    } finally {

      setIsCopying(false);

    }

  }, [
    selectedCopyFromUsers,
    selectedCopyToUsers,
  ]);


  // --------------------------------------------------
  // Close popup and clear state
  // --------------------------------------------------

  const handlePopupClose = useCallback(() => {

    if (fromTimer.current) {
      clearTimeout(fromTimer.current);
    }

    if (toTimer.current) {
      clearTimeout(toTimer.current);
    }

    fromRequestId.current++;

    toRequestId.current++;

    setCopyFromUserOption([]);

    setCopyToUserOption([]);

    setSelectedCopyFromUsers(undefined);

    setSelectedCopyToUsers(undefined);

    setCopySourceAssignment([]);

    setIsCopying(false);

    onClose();

  }, [onClose]);


  // --------------------------------------------------
  // Return
  // --------------------------------------------------

  return {

    copyFromUserOption,

    selectedCopyFromUsers,

    copyToUserOption,

    selectedCopyToUsers,

    copySourceAssignment,

    setSelectedCopyFromUsers,

    setSelectedCopyToUsers,

    fetchAllUsers,

    handleCopyFromSearch,

    handleCopyToSearch,

    handleCopy,

    isCopying,

    handlePopupClose,

  };

};

export default useCopyFrom;
