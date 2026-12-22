"use client";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import style from "./SearchUser.module.css";
import DsGlobalSearch from "@/lib/Elements/DsComponents/DsInputs/DsGlobalSearch";
import React from "react";
import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";

const SearchUser = () => {
  const { ActionContext } = useUserRolePermissionContext();
  const { setSearchedUsers } = ActionContext;
  const organizationId = useOrganizationId();

  return (
    <div className={style.usersearchContainer}>
      <div className={style.searchField}>
        <DsGlobalSearch
          id="UserSearch"
          placeholder="Search by users..."
          containerClasses={style.fullWidthSearch}
          onSearch={setSearchedUsers}
          onClear={() => setSearchedUsers("")}
          disable={organizationId === undefined}
        />
      </div>
    </div>
  );
};

export default React.memo(SearchUser);
