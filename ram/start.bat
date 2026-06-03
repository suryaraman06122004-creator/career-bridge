@echo off
title Career Bridge
echo Starting Career Bridge...
echo Open http://careerbridge.com in your browser
echo Press Ctrl+C to stop
cd /d "%~dp0"
node scripts/serve.mjs
