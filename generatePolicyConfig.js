const fs = require("fs");
const path = require("path");

const configPath = path.join(__dirname, "lib", "Default.config.json");
const outputDir = path.join(__dirname, "public", "app-config");

const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));

function createPolicies(ids, policyObj) {
  return Object.fromEntries(ids.map((id) => [id, policyObj]));
}

const alwaysPolicy = { editable: true, visible: true };
const visibleOnlyPolicy = { editable: false, visible: true };
const neverPolicy = { editable: false, visible: false };

const defaultPolicies = {
  ...createPolicies(config.DEFAULT_VISIBLE_EDITABLE || [], alwaysPolicy),
  ...createPolicies(config.DEFAULT_VISIBLE_NON_EDITABLE_POLICY_IDS || [], visibleOnlyPolicy),
  ...createPolicies(config.DEFAULT_NOT_VISIBLE || [], neverPolicy),
};

if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

fs.writeFileSync(
  path.join(outputDir, "defaultPolicies.json"),
  JSON.stringify(defaultPolicies, null, 2)
);

console.log("defaultPolicies.json generated successfully.");
