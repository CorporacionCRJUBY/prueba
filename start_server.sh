#!/bin/bash
cd /workspace/ACADEMIX
export PORT=3000
export HOST=0.0.0.0
export NODE_ENV=development
exec node backend/server.js
