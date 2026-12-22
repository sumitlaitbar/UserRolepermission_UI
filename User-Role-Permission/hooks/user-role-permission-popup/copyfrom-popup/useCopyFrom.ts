
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  Dispatch,
  FormEvent,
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
import type { UserRoleApiResponse } from "@/User-Role-Permission/types/type";
import { copyUserRoles } from "@/User-Role-Permission/services/copyfrom-popup/copyFromService";

export interface CopyUserRolesApiResponse {
  success: boolean;
  message?: string;
}
    
export  interface CopyUserRolesPayload {
  sourceUserId: number;
  destinationUserIds: number[];
}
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
    useState<DsSelectOption[] | undefined>();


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

 const fromController = useRef<AbortController | null>(null);
  const toController = useRef<AbortController | null>(null);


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
        organizationId:   selectedOrganizationId ,
        pageNumber: 1,
        pageSize: USER_PAGE_SIZE,
        status: "ACTV",
      });

      const options = mapUsersToOptions(response.items ?? []);

      usersCache.current = {
        options,
      };

      setCopyFromUserOption(options)
      setCopyToUserOption(options);

    } catch (error) {

      console.error("Failed to fetch users:", error);
      setCopyFromUserOption([]);
      setCopyToUserOption([]);
      setSelectedCopyFromUsers(undefined);
      setSelectedCopyToUsers(undefined);

    }

  }, [selectedOrganizationId]);


  const searchUsers = useCallback(
    async (
      searchTerm: string,
      requestId: number,
      currentRequestId: MutableRefObject<number>,
      setOptions: Dispatch<SetStateAction<DsSelectOption[]>>,
      controller: AbortController
    ) => {

      try {

        const response = await getUsers({
          searchTerm,
          organizationId: selectedOrganizationId ,
          signal: controller.signal,
        });

        // Ignore outdated API responses.
        if (requestId !== currentRequestId.current) return;

        const options = mapUsersToOptions(response.items ?? "No matching record found");

        setOptions(options);
        
      } catch (error) {
        if(error instanceof Error && error.name === "AbortError"){
            throw new Error("Search aborted");
        }
        if (requestId === currentRequestId.current) {
          setOptions([]);

        }

      }

    },
    [selectedOrganizationId]
  );




  const handleCopyFromSearch = useCallback(
    (e: FormEvent<HTMLElement>) => {

      const searchTerm = (
        e.target as HTMLInputElement
      ).value.trim();

      if (fromTimer.current) {
        clearTimeout(fromTimer.current);
      }

      fromController.current?.abort();
      fromController.current= null;


      const requestId = ++fromRequestId.current;

      if (searchTerm.length <= SEARCH_MIN_LENGTH) {

        setCopyFromUserOption(
          usersCache.current?.options ?? []
        );

        return;
      }

      fromTimer.current = setTimeout(() => {

        const controller = new AbortController();
        fromController.current = controller;

        searchUsers(
          searchTerm,
          requestId,
          fromRequestId,
          setCopyFromUserOption,
          controller

        );

      }, SEARCH_DEBOUNCE);

    },
    [searchUsers]
  );



  const handleCopyToSearch = useCallback(
    (e: FormEvent<HTMLElement>) => {

      const searchTerm = (
        e.target as HTMLInputElement
      ).value.trim();

      if (toTimer.current) {
        clearTimeout(toTimer.current);
      }

      toController.current?.abort();
      toController.current= null;

      const requestId = ++toRequestId.current;

      if (searchTerm.length <= SEARCH_MIN_LENGTH) {

        setCopyToUserOption(
          usersCache.current?.options ?? []
        );

        return;
      }

      toTimer.current = setTimeout(() => {
         
        const controller = new AbortController();

        toController.current = controller;

        searchUsers(
          searchTerm,
          requestId,
          toRequestId,
          setCopyToUserOption,
          controller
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

      fromController.current?.abort();
      fromController.current = null;

      toController.current?.abort();
      toController.current = null;

      fromRequestId.current++;
      toRequestId.current++;

    };

  }, []);

  const handleCopy = useCallback(async (): Promise<CopyUserRolesApiResponse> => {
    const sourceUserId = Number(selectedCopyFromUsers?.value);
    const destinationUserIds = (selectedCopyToUsers ?? [])
      .map((user) => Number(user.value))
      .filter((id) => Number.isInteger(id) && id > 0);

    if (
      !Number.isInteger(sourceUserId) ||
      sourceUserId <= 0 ||
      destinationUserIds.length === 0 ||
      destinationUserIds.includes(sourceUserId)
    ) {
      return {
        success: false,
        message: "Select a source user and at least one different destination user.",
      };
    }

    try {
      setIsCopying(true);
      const payload: CopyUserRolesPayload = {
        sourceUserId,
        destinationUserIds,
      };

      const response: CopyUserRolesApiResponse = await copyUserRoles(payload);

      if (!response.success) {
        throw new Error(response.message || "Unable to copy user roles.");
      }

      setSelectedCopyFromUsers(undefined);
      setSelectedCopyToUsers([]);
      setCopyFromUserOption([]);
      setCopyToUserOption([]);

      return {
        success: true,
        message: response.message,
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : "Failed to copy user roles.",
      };
    } finally {
      setIsCopying(false);
    }
  }, [
    selectedCopyFromUsers,
    selectedCopyToUsers,
  ]);

 

  const handlePopupClose = useCallback(() => {

    if (fromTimer.current) {
      clearTimeout(fromTimer.current);
    }

    if (toTimer.current) {
      clearTimeout(toTimer.current);
    }

    fromController.current?.abort();
    fromController.current = null;

    toController.current?.abort();
    toController.current = null;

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
