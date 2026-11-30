#!/bin/zsh
cd -- "${0:A:h}"
if command -v python3 >/dev/null 2>&1; then
  python3 preview.py
else
  print 'Python 3 is required for the local preview. Install Python 3 from python.org, then open START.command again.'
fi
print '\nPreview closed. Press Return to close this window.'
read
