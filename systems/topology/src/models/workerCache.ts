export type WorkerCache = {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
  delete(request: Request): Promise<boolean>;
};

export type WorkerCacheStorage = {
  default?: WorkerCache;
  open?: (name: string) => Promise<WorkerCache>;
};
