

export type AppRole =
  | "farmer"
  | "office"
  | "lab"
  | "scientist"
  | "admin";

export type Capability =
  | "report:submit"
  | "report:view"
  | "report:update-status"
  | "farmer:register"
  | "sample:register"
  | "sample:transition"
  | "result:enter"
  | "result:verify-release"
  | "result:view-released"
  | "query:open"
  | "query:reply"
  | "notice:publish"
  | "alert:publish"
  | "event:manage"
  | "admin:users"
  | "admin:reference"
  | "admin:audit"
  | "admin:settings";

const matrix: Record<
  AppRole,
  Partial<Record<Capability, "allow" | "own" | "district">>
> = {
  farmer: {
    "report:submit": "own",
    "report:view": "own",
    "result:view-released": "own",
    "query:open": "own",
  },
  office: {
    "report:submit": "district",
    "report:view": "district",
    "farmer:register": "district",
    "result:view-released": "district",
    "query:open": "allow",
  },
  lab: {
    "report:view": "allow",
    "sample:register": "allow",
    "sample:transition": "allow",
    "result:enter": "allow",
    "result:view-released": "allow",
  },
  scientist: {
    "report:view": "allow",
    "report:update-status": "allow",
    "sample:register": "allow",
    "sample:transition": "allow",
    "result:enter": "allow",
    "result:verify-release": "allow",
    "result:view-released": "allow",
    "query:reply": "allow",
    "notice:publish": "allow",
    "alert:publish": "allow",
    "event:manage": "allow",
  },
  admin: {
    "report:view": "allow",
    "result:view-released": "allow",
    "admin:users": "allow",
    "admin:reference": "allow",
    "admin:audit": "allow",
    "admin:settings": "allow",
  },
};

export function can(
  role: AppRole,
  capability: Capability,
  scope?: "own" | "district",
): "allow" | "own" | "district" | false {
  const entry = matrix[role]?.[capability];
  if (!entry) return false;
  if (scope && entry !== scope && entry !== "allow") return false;
  return entry;
}

export function canAny(
  roles: AppRole[],
  capability: Capability,
  scope?: "own" | "district",
): "allow" | "own" | "district" | false {
  for (const role of roles) {
    const result = can(role, capability, scope);
    if (result) return result;
  }
  return false;
}

export function rolesWithCapability(capability: Capability): AppRole[] {
  return (Object.keys(matrix) as AppRole[]).filter(
    (role) => matrix[role][capability],
  );
}
