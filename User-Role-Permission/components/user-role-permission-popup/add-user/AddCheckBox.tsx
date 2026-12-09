"use client";

import { useEffect, useMemo, useState } from "react";

import DsPopup, { ClosePopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";

import DsCheckbox from "@/lib/Elements/DsComponents/DsCheckbox/DsCheckbox";
import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";

import { TableProvider } from "@/lib/Elements/DsComponents/DsTableNew/TableProvider";

import Table from "@/lib/Elements/DsComponents/DsTableNew/Table";

import { TableColumn, TableRowData } from "@/lib/Elements/DsComponents/DsTableNew/types";

import { LocationFlags } from "./AddUserRoleTable";
import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import styles from "./AddCheckBox.module.css";
const POPUP_ID = "AddCheckboxPopup";

interface AddCheckboxRow extends TableRowData {
  rowId: number;
  locationId: string;
  locationName: string;
  isDefault: boolean;
  isProfileVisible: boolean;
}

interface AddCheckboxProps {
  isOpen: boolean;
  roleName: string;
  appName: string;
  locations: DsSelectOption[];
  locationFlags?: Record<string, LocationFlags>;
  onSave: (flags: Record<string, LocationFlags>) => void;
  onClose: () => void;
}

export const getLocationId = (value: DsSelectOption["value"]): string => {
  if (typeof value === "string") {
    return value;
  }

  return value
    .map((option) => getLocationId(option.value))
    .filter(Boolean)
    .join(",");
};
const AddCheckBox = ({
  isOpen,
  roleName,
  appName,
  locations,
  locationFlags,
  onSave,
  onClose,
}: AddCheckboxProps) => {
  const [draftFlags, setDraftFlags] = useState<Record<string, LocationFlags>>({});

  useEffect(() => {
    if (!isOpen) return;

    const initialFlags: Record<string, LocationFlags> = {};

    locations.forEach((location) => {
      const locationId = getLocationId(location.value);

      initialFlags[locationId] = {
        isDefault: locationFlags?.[locationId]?.isDefault ?? false,
        isProfileVisible: locationFlags?.[locationId]?.isProfileVisible ?? false,
      };
    });

    setDraftFlags(initialFlags);
  }, [isOpen, locations, locationFlags]);

  const tableRows = useMemo<AddCheckboxRow[]>(
    () =>
      locations.map((location, index) => {
        const locationId = getLocationId(location.value);

        return {
          rowId: index,
          locationId,
          locationName: location.label,
          isDefault: draftFlags[locationId]?.isDefault ?? false,
          isProfileVisible: draftFlags[locationId]?.isProfileVisible ?? false,
        };
      }),
    [locations, draftFlags]
  );

  const hasChanges = locations.some((location) => {
    const locationId = getLocationId(location.value);
    const initialFlags = locationFlags?.[locationId];
    const currentFlags = draftFlags[locationId];

    return (
      currentFlags !== undefined &&
      (currentFlags.isDefault !== (initialFlags?.isDefault ?? false) ||
        currentFlags.isProfileVisible !== (initialFlags?.isProfileVisible ?? false))
    );
  });

  const updateFlag = (locationId: string, field: keyof LocationFlags, checked: boolean) => {
    setDraftFlags((previous) => ({
      ...previous,
      [locationId]: {
        isDefault: previous[locationId]?.isDefault ?? false,
        isProfileVisible: previous[locationId]?.isProfileVisible ?? false,
        [field]: checked,
      },
    }));
  };

  const columns: TableColumn[] = [
    {
      id: "location",
      header: "Location",
      accessor: "locationName",
      className: styles.locationColumn,
      cellRenderer: (_value, row) => <span>{row.locationName}</span>,
    },
    {
      id: "isDefault",
      header: "IsDefault Visible",
      accessor: "isDefault",
      className: styles.checkboxColumn,
      cellRenderer: (_value, row) => (
        <DsCheckbox
          id={`AddDefault-${row.locationId}`}
          name={`AddDefault-${row.locationId}`}
          value={row.locationId}
          label=""
          isChecked={row.isDefault}
          onChange={(event) => updateFlag(row.locationId, "isDefault", event.target.checked)}
        />
      ),
    },
    {
      id: "isProfileVisible",
      header: "IsProfile Visible",
      accessor: "isProfileVisible",
      className: styles.checkboxColumn,
      cellRenderer: (_value, row) => (
        <DsCheckbox
          id={`AddProfile-${row.locationId}`}
          name={`AddProfile-${row.locationId}`}
          value={row.locationId}
          label=""
          isChecked={row.isProfileVisible}
          onChange={(event) => updateFlag(row.locationId, "isProfileVisible", event.target.checked)}
        />
      ),
    },
  ];

  const handleSave = () => {
    onSave(draftFlags);
    ClosePopup(POPUP_ID);
    onClose();
  };

  const handleClose = () => {
    ClosePopup(POPUP_ID);
    onClose();
  };

  return (
    <DsPopup
      id={POPUP_ID}
      title={`${roleName} - ${appName}`}
      size="auto"
      position="center"
      className={styles.checkboxDetailPopup}
      onClose={handleClose}
    >
      <div className={styles.checkboxPopup}>
        <div className={styles.checkboxTable}>
          <TableProvider
            data={tableRows}
            columns={columns}
            isSelectable={false}
            tableStyle={{ width: "100%" }}
            isScrollable={true}
          >
            <Table />
          </TableProvider>
        </div>

        <div className={styles.checkboxFooter}>
          <DsButton
            id="SaveAddUserRoleDetails"
            label="Save"
            buttonSize="btnMedium"
            buttonColor="btnPrimary"
            buttonViewStyle="btnContained"
            disable={!hasChanges}
            onClick={handleSave}
          />
        </div>
      </div>
    </DsPopup>
  );
};

export default AddCheckBox;
