import { Request, RequestStatus } from "@/types";

const initialSeedRequests: Request[] = [
  {
    id: "req-1001",
    title: "Monitor stand replacement",
    description:
      "My current desk monitor stand is unstable and does not hold height. Requesting an adjustable replacement arm.",
    status: "Submitted",
    createdBy: "user-creator-1",
    createdAt: "2026-12-28T09:15:00.000Z",
    updatedAt: "2026-12-28T10:30:00.000Z",
  },
  {
    id: "req-1002",
    title: "Annual IDE license renewal",
    description:
      "Renew the yearly developer IDE subscription for frontend and TypeScript project work.",
    status: "Approved",
    createdBy: "user-creator-1",
    createdAt: "2026-12-22T11:00:00.000Z",
    updatedAt: "2026-12-23T14:20:00.000Z",
  },
  {
    id: "req-1003",
    title: "Workshop travel reimbursement",
    description:
      "Train fare and one-night accommodation for the regional web accessibility workshop in January.",
    status: "Draft",
    createdBy: "user-creator-1",
    createdAt: "2026-12-29T16:40:00.000Z",
    updatedAt: "2026-12-29T16:40:00.000Z",
  },
  {
    id: "req-1004",
    title: "External analytics add-on",
    description:
      "Add a paid third-party analytics plugin for internal dashboard tracking.",
    status: "Rejected",
    createdBy: "user-creator-1",
    createdAt: "2026-12-19T08:45:00.000Z",
    updatedAt: "2026-12-20T12:10:00.000Z",
  },
];

// Keep the in-memory store on globalThis so Next.js dev HMR reloads
// do not wipe created requests mid-session. Data still resets on a
// full server restart or across serverless instances.
const globalForStore = globalThis as typeof globalThis & {
  __requestManagerRequests?: Request[];
};

function getStore(): Request[] {
  if (!globalForStore.__requestManagerRequests) {
    globalForStore.__requestManagerRequests = initialSeedRequests.map((item) => ({
      ...item,
    }));
  }

  return globalForStore.__requestManagerRequests;
}

export function getAllRequests(): Request[] {
  return [...getStore()]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((item) => ({ ...item }));
}

export function getRequestById(id: string): Request | undefined {
  const found = getStore().find((request) => request.id === id);
  return found ? { ...found } : undefined;
}

export function createRequest(
  data: Pick<Request, "title" | "description" | "createdBy">
): Request {
  const now = new Date().toISOString();
  const newRequest: Request = {
    id: crypto.randomUUID(),
    title: data.title,
    description: data.description,
    status: "Draft",
    createdBy: data.createdBy,
    createdAt: now,
    updatedAt: now,
  };

  getStore().push(newRequest);

  return { ...newRequest };
}

export function updateRequestStatus(
  id: string,
  status: RequestStatus
): Request | undefined {
  const request = getStore().find((item) => item.id === id);

  if (!request) {
    return undefined;
  }

  request.status = status;
  request.updatedAt = new Date().toISOString();

  return { ...request };
}
