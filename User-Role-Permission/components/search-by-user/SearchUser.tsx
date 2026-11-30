"use client";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import style from "./SearchUser.module.css";
import IconFactory from "@/lib/Elements/IconComponent";
import MultiSearchComponent from "@/lib/Elements/DsComponents/DsMultiSearch/DsMultiSearch";

const SearchUser = () => {
  const { context, ActionContext } = useUserRolePermissionContext();

  const { searchedUsers } = context;
  const { setSearchedUsers } = ActionContext;

  return (
    <div className={style.usersearchContainer}>
      <div className={style.searchField}>
        <div className={style.searchIcon}>
          <IconFactory name="search2" />
        </div>

        <MultiSearchComponent
          id="UserSearch"
          placeholder="Search by users..."
          options={[]}
          selectedOptions={[]}
          setOptions={() => {}}
          setSelectOptions={() => {}}
          onChange={(e) => {
            const input = e.target as HTMLInputElement;
            setSearchedUsers(input.value);
          }}
        />
      </div>
    </div>
  );
};

export default SearchUser;
