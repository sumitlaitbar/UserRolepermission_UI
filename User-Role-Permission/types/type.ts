
// User details

// User API response
export interface UserApiResponse {
  items: User[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

// App API response
export interface AppOption {
  appId: string;
  appName: string;
}

// Role API response
export interface RoleOption {
  roleId: string;
  roleName: string;
}

// Apps by RoleIds 
export interface RoleAppResponse {
  roleId: number;
  roleName: string;
  appId: number;
  appName: string;
}

// Organization unit details
export interface OrganizationUnit {
  organizationUnitId: number;
  organizationUnitName: string;
  organizationUnitType: string;
  organizationUnitSubType?: string | null;
}


// User details from API
export interface User {
  personId: number;
  displayName?: string | null;
  firstName?: string | null;
  middleName?: string | null;
  lastName?: string | null;
  domainId?: string | null;
  
  legacyInfo?:string | null ;
  
  pLegacyInfo?: {
    employeeId?: string | null;
    domainId?: string | null;
    officialMailId?: string | null;
  
  };
}
// User table row

export interface UserTableRow {
  rowId: number;
  user: string;
  fullName: string;
  organizationUnits: string[];
  userDetails: User;
}

// Existing user-role assignment returned by GET API
export interface UserRoleApiResponse {
  userRoleId: number;
  userId: number;
  roleId: number;
  organizationUnitId?: number | string | null;
  isDefault: number | null;
  isProfileVisible: number;
  status?: string | null;
  createdDate?: string | null;
}


// Bulk user-role assignment response
export interface UserOrganizationUnitAssignment {
  userId: number;
  organizationUnitId: number;
}

