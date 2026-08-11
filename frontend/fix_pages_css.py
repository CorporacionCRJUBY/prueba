#!/usr/bin/env python3
"""Fix broken @keyframes dedup remnants in Pages.css.

The dedup_keyframes.py script replaced duplicate @keyframes blocks with a
comment, but in some cases it left behind orphaned `to { ... }` blocks and
stray closing braces. This script cleans up all such remnants.

Strategy:
1. Read the file line by line.
2. When we encounter a line that is (or ends with) the "duplicado eliminado"
   comment, we need to skip the orphaned keyframe body that follows.
3. The orphaned body can be:
   a. On the same line after the comment: `/* ... duplicado eliminado */ to { ... } }`
   b. On the next line(s): `to { opacity: 1; ... }` then `}`
   c. Just a stray `}` on the same line: `/* ... duplicado eliminado */ }`
4. We detect and remove these orphaned tokens while preserving the comment.
"""

import re

CSS_PATH = "src/assets/css/components/Pages.css"

with open(CSS_PATH, "r", encoding="utf-8") as f:
    content = f.read()

lines = content.split("\n")
out_lines = []
skip_mode = False  # when True, we are skipping orphaned keyframe body lines
brace_depth = 0

DEDUP_MARKER = "duplicado eliminado"

i = 0
while i < len(lines):
    line = lines[i]
    stripped = line.strip()

    if DEDUP_MARKER in line:
        # This line has the dedup comment. Check what's after the comment.
        # Find the comment end position
        comment_end = line.index("*/") + 2 if "*/" in line else len(line)
        after_comment = line[comment_end:].strip()

        # Determine indentation of the comment line (to preserve formatting)
        indent = line[:len(line) - len(line.lstrip())]

        if after_comment == "":
            # Comment is alone on the line. The orphaned body might be on
            # subsequent lines. Look ahead for `to {` or `from {` or stray `}`.
            # We keep the comment, then skip ahead through orphaned keyframe
            # body lines until we've consumed a balanced block or a stray brace.
            out_lines.append(line)  # keep the comment

            # Look ahead: skip orphaned keyframe body
            j = i + 1
            # Skip blank lines
            while j < len(lines) and lines[j].strip() == "":
                j += 1

            # Check if next non-blank line is orphaned keyframe body
            if j < len(lines):
                nxt = lines[j].strip()
                # Pattern: "to { ... }" possibly with closing "}" on same or next line
                if nxt.startswith("to {") or nxt.startswith("from {"):
                    # This is orphaned keyframe content - skip it and the
                    # following closing brace if the to/from block is self-closing
                    # Count braces in this line
                    opens = nxt.count("{")
                    closes = nxt.count("}")
                    if opens == closes:
                        # Self-closing like "to { opacity: 1; transform: translateY(0); }"
                        j += 1
                        # Now there might be a stray "}" on the next line
                        # (the closing brace of the original @keyframes block)
                        while j < len(lines) and lines[j].strip() == "":
                            j += 1
                        if j < len(lines) and lines[j].strip() == "}":
                            j += 1  # skip the stray closing brace
                    else:
                        # Multi-line to/from block - skip until balanced
                        depth = opens - closes
                        j += 1
                        while j < len(lines) and depth > 0:
                            depth += lines[j].count("{") - lines[j].count("}")
                            j += 1
                        # skip trailing stray }
                        while j < len(lines) and lines[j].strip() == "":
                            j += 1
                        if j < len(lines) and lines[j].strip() == "}":
                            j += 1
                elif nxt == "}":
                    # Just a stray closing brace
                    j += 1

            i = j
            continue
        else:
            # There's content after the comment on the same line.
            # This is like: /* ... duplicado eliminado */ to { ... } }
            # or: /* ... duplicado eliminado */ }
            # We keep just the comment, discard the rest.
            new_line = line[:comment_end].rstrip()
            out_lines.append(new_line)
            i += 1
            continue

    out_lines.append(line)
    i += 1

# Write back
with open(CSS_PATH, "w", encoding="utf-8") as f:
    f.write("\n".join(out_lines))

print(f"Fixed {CSS_PATH}")
print(f"Lines: {len(lines)} -> {len(out_lines)}")
