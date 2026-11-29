'use strict';
// Live entry point (Hostinger Node.js app): the built React site in web/dist plus the same /api routes as local.
// Settings such as GROQ_API_KEY come from the host's environment variables, never from files in this repository.
process.env.SITE_DIR = 'web/dist';
process.env.PUBLIC_SERVER = '1';
process.env.HOST = process.env.HOST || '0.0.0.0';
process.env.TRUST_PROXY = process.env.TRUST_PROXY || '1';   // the host's proxy passes on the visitor's address
require('./dev-server.js');
