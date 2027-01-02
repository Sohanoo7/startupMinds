export function observe<TRequest extends Request>(route: string, handler: (request: TRequest) => Promise<Response>) {
  return async (request: TRequest) => {
    const id = crypto.randomUUID();
    const start = performance.now();
    let response: Response;
    try {
      response = await handler(request);
    } catch {
      response = Response.json({ error: "The request could not be completed" }, { status: 500 });
    }
    const event = { event: "api_request", requestId: id, route, method: request.method,
      status: response.status, durationMs: Math.round(performance.now() - start) };
    if (response.status >= 500) console.error(JSON.stringify(event));
    else console.info(JSON.stringify(event));
    response.headers.set("X-Request-ID", id);
    return response;
  };
}
