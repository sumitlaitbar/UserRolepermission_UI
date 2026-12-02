import { UserRolePermissionPage } from "@/User-Role-Permission/components/UserRolePermissionPage";
import { UserRolePermissionContextProvider } from "@/User-Role-Permission/context/UserRolePermissionContext";
import DsElLayout from "@/lib/Elements/ERPComponents/DsElLayout/DsElLayout";

const Home = () => {
  return (
    <DsElLayout applicationName="User Role Permission" hasNavigation>
      <div className="UserRolePermissionUI">
        <UserRolePermissionContextProvider>
          <UserRolePermissionPage />
        </UserRolePermissionContextProvider>
      </div>
    </DsElLayout>
  );
};

export default Home;
