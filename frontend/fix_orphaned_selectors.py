#!/usr/bin/env python3
"""
Fix orphaned comma selectors in Pages.css.

The dedup script sometimes left orphaned selectors like:
  .some-class th,
  @media ...

This happens when a comma-separated selector rule had one of its
selectors removed. We need to fix these by either:
1. Removing the orphaned selector if the following content is not a
   continuation of the rule
2. Or reconnecting them properly

More broadly, we need to validate the CSS structure and fix any
orphaned selectors (lines ending with comma but not followed by a
selector).
"""

import re

PAGES_CSS = "src/assets/css/components/Pages.css"

content = open(PAGES_CSS).read()
lines = content.split('\n')

fixed_lines = []
i = 0
fixes = 0

while i < len(lines):
    line = lines[i]
    stripped = line.strip()

    # Check for orphaned comma selector (line ends with comma, and it's a selector)
    if stripped.endswith(',') and '{' not in stripped and not stripped.startswith('@') and not stripped.startswith('/*'):
        # This is a selector that ends with comma. Check what follows.
        # Look ahead past blank lines
        j = i + 1
        while j < len(lines) and lines[j].strip() == '':
            j += 1

        if j < len(lines):
            next_stripped = lines[j].strip()
            # If next line is a selector or continuation, keep as-is
            # If next line is @media, @keyframes, or closing brace, this is orphaned
            if next_stripped.startswith('@') or next_stripped == '}' or next_stripped == '':
                # Orphaned! Remove this line (and trailing comma)
                fixes += 1
                i += 1
                continue
            # If next line starts with . or # or a tag name, it's a valid continuation
            # Keep it
        else:
            # End of file, orphaned
            fixes += 1
            i += 1
            continue

    fixed_lines.append(line)
    i += 1

# Also fix: selectors ending with comma followed by closing brace
# e.g. ".something,\n}" → remove the selector line
result = '\n'.join(fixed_lines)

# Clean up multiple blank lines
result = re.sub(r'\n{4,}', '\n\n\n', result)

with open(PAGES_CSS, 'w') as f:
    f.write(result)

print(f"Fixed {fixes} orphaned comma selectors")
print(f"Lines: {len(lines)} -> {len(fixed_lines)}")
