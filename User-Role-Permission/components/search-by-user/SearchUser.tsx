"use client";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import style from "./SearchUser.module.css";
import DsGlobalSearch from "@/lib/Elements/DsComponents/DsInputs/DsGlobalSearch";

const SearchUser = () => {
  const { ActionContext } = useUserRolePermissionContext();
  const { setSearchedUsers } = ActionContext;

  return (
    <div className={style.usersearchContainer}>
      <div className={style.searchField}>
        <DsGlobalSearch
          id="UserSearch"
          placeholder="Search by users..."
          containerClasses={style.fullWidthSearch}
          onSearch={setSearchedUsers}
          onClear={() => setSearchedUsers("")}
        />
      </div>
    </div>
  );
};

export default SearchUser;
