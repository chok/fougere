interface PinnedFile {
  url: string;
  integrity: string;
}

const SWAGGER = {
  script: {
    url: 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.33.1/swagger-ui-bundle.js',
    integrity: 'sha384-ZPehFMQommnnuaZ4rpxgkgTT2DKFVp4hZC/7pLit+9Lek9T1YGSo23eHFbvNkXkw',
  },
  style: {
    url: 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.33.1/swagger-ui.css',
    integrity: 'sha384-Ov4/wv3j2bmct8cDc5X4ngJZohVPzEmc6uDPH8WeljUxO5vtoykvMEfbu9Vh6RaW',
  },
} satisfies Record<string, PinnedFile>;

const SCALAR: PinnedFile = {
  url: 'https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.72.3/dist/browser/standalone.js',
  integrity: 'sha384-HWi/QCSPi64AQ0xBXFGDk+7gmvZ4hJ/7sZMIXqWVz6Ikb6+Cxej/hWKaomOStyFb',
};

/** A page that reads an OpenAPI document, each file it loads pinned by version and by hash. */
export class DocsPage {
  constructor(private readonly url: string) {}

  swagger(): string {
    return DocsPage.html(
      `<link rel="stylesheet" href="${SWAGGER.style.url}" integrity="${SWAGGER.style.integrity}" crossorigin="anonymous">`,
      `<div id="swagger-ui"></div>
  <script src="${SWAGGER.script.url}" integrity="${SWAGGER.script.integrity}" crossorigin="anonymous"></script>
  <script>SwaggerUIBundle({ url: ${JSON.stringify(this.url)}, dom_id: '#swagger-ui' })</script>`,
    );
  }

  scalar(): string {
    return DocsPage.html(
      '',
      `<div id="app"></div>
  <script src="${SCALAR.url}" integrity="${SCALAR.integrity}" crossorigin="anonymous"></script>
  <script>Scalar.createApiReference('#app', { url: ${JSON.stringify(this.url)}, telemetry: false })</script>`,
    );
  }

  private static html(head: string, body: string): string {
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>API reference</title>
  ${head}
</head>
<body>
  ${body}
</body>
</html>
`;
  }
}
