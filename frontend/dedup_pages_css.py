#!/usr/bin/env python3
"""
Deduplicate and consolidate Pages.css.

Strategy:
1. Parse CSS into rule blocks (selector + declarations).
2. For selectors already defined in base.css, skip them (base.css is the
   single source of truth for design-system classes).
3. For duplicate selectors within Pages.css, keep only the FIRST definition
   (which tends to be the one from the "canonical" component, often with
   design tokens). Skip later duplicates.
4. Preserve @keyframes, @media blocks, and comments.
5. Report what was removed.
"""

import re
import sys

PAGES_CSS = "src/assets/css/components/Pages.css"
BASE_CSS = "src/assets/css/base.css"

# ── 1. Load base.css selectors (the "already defined" set) ──────────────

base_content = open(BASE_CSS).read()
base_content_nocomments = re.sub(r'/\*.*?\*/', '', base_content, flags=re.DOTALL)
base_selectors_raw = re.findall(r'(\.[a-zA-Z][\w-]*(?:\.[a-zA-Z][\w-]*)*)\s*\{', base_content_nocomments)
# Extract just the primary class name (first .class) for matching
base_classes = set()
for sel in base_selectors_raw:
    # Get all class names from the selector
    classes = re.findall(r'\.([a-zA-Z][\w-]*)', sel)
    base_classes.update(classes)

print(f"Base.css defines {len(base_classes)} class names")

# ── 2. Parse Pages.css into top-level blocks ────────────────────────────

content = open(PAGES_CSS).read()

# We need to parse the CSS carefully, handling:
# - Comments /* ... */
# - @keyframes blocks (nested braces)
# - @media blocks (nested braces)
# - Regular rules .selector { ... }
# - The file uses heavy indentation from extraction (12 spaces)

# Tokenize into blocks by tracking brace depth
lines = content.split('\n')
output_lines = []
i = 0
seen_selectors = {}  # selector -> line number in output
removed_count = 0
kept_count = 0
removed_in_base = 0

def get_primary_selector(sel_text):
    """Extract the first .class name from a selector string."""
    m = re.search(r'\.([a-zA-Z][\w-]*)', sel_text)
    return m.group(1) if m else None

def is_at_rule(line):
    """Check if line starts an @rule."""
    return line.strip().startswith('@')

def is_comment(line):
    return line.strip().startswith('/*')

def is_selector_line(line):
    """A line that contains a selector followed by { (possibly on same line)."""
    stripped = line.strip()
    return '{' in stripped and not stripped.startswith('@') and not stripped.startswith('/*')

def is_closing_brace(line):
    return line.strip() == '}'

# Process line by line, accumulating blocks
while i < len(lines):
    line = lines[i]
    stripped = line.strip()

    # Pass through comments and blank lines
    if stripped == '' or is_comment(line):
        output_lines.append(line)
        i += 1
        continue

    # Handle @keyframes and @media (keep everything inside)
    if is_at_rule(line):
        # Collect the entire @ block (with nested braces)
        block_lines = [line]
        depth = line.count('{') - line.count('}')
        i += 1
        while i < len(lines) and depth > 0:
            block_lines.append(lines[i])
            depth += lines[i].count('{') - lines[i].count('}')
            i += 1
        output_lines.extend(block_lines)
        continue

    # Handle regular CSS rule: selector(s) { ... }
    if '{' in stripped:
        # This is a selector line. Get the selector text before {
        brace_pos = line.index('{')
        selector_text = line[:brace_pos].strip()

        # Get primary class name
        primary = get_primary_selector(selector_text)

        # Check if this selector is already in base.css
        if primary and primary in base_classes:
            # Skip this rule entirely (including its body)
            depth = line.count('{') - line.count('}')
            i += 1
            while i < len(lines) and depth > 0:
                depth += lines[i].count('{') - lines[i].count('}')
                i += 1
            removed_in_base += 1
            continue

        # Check if we've seen this exact selector before in Pages.css
        if primary and primary in seen_selectors:
            # Skip duplicate
            depth = line.count('{') - line.count('}')
            i += 1
            while i < len(lines) and depth > 0:
                depth += lines[i].count('{') - lines[i].count('}')
                i += 1
            removed_count += 1
            continue

        # Keep this rule
        if primary:
            seen_selectors[primary] = len(output_lines)

        # Collect the full rule block
        block_lines = [line]
        depth = line.count('{') - line.count('}')
        i += 1
        while i < len(lines) and depth > 0:
            block_lines.append(lines[i])
            depth += lines[i].count('{') - lines[i].count('}')
            i += 1
        output_lines.extend(block_lines)
        kept_count += 1
        continue

    # Other lines (shouldn't happen in valid CSS but just in case)
    output_lines.append(line)
    i += 1

# ── 3. Write output ─────────────────────────────────────────────────────

result = '\n'.join(output_lines)
# Clean up: remove runs of more than 2 blank lines
result = re.sub(r'\n{4,}', '\n\n\n', result)

with open(PAGES_CSS, 'w') as f:
    f.write(result)

print(f"\nResults:")
print(f"  Rules kept:              {kept_count}")
print(f"  Duplicates removed:      {removed_count}")
print(f"  Already in base.css:     {removed_in_base}")
print(f"  Lines: {len(lines)} -> {len(output_lines)}")
