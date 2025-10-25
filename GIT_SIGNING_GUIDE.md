# Git Commit Signing - Quick Reference Guide

## Your Current Configuration

Your Git is already configured for automatic SSH commit signing:

```bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
```

✅ **All commits are now automatically signed!**

---

## Daily Git Workflow with Signed Commits

### 1. Check What Changed
```bash
# Quick status
git status

# Detailed diff
git diff

# Summary of changes
git diff --stat
```

### 2. Stage Your Changes
```bash
# Stage specific files
git add src/file1.ts src/file2.ts

# Stage all modified files
git add -u

# Stage everything (new + modified)
git add .

# Interactive staging (choose what to stage)
git add -p
```

### 3. Commit with Signature
```bash
# Simple commit (auto-signed because of global config)
git commit -m "Your commit message"

# Explicit signature flag (optional, already auto-signing)
git commit -S -m "Your commit message"

# Multi-line commit with HEREDOC (recommended for detailed messages)
git commit -m "$(cat <<'EOF'
Short title (50 chars or less)

Longer description explaining what and why.
Can span multiple lines.

- Bullet points work well
- List your changes
- Explain the reasoning

Fixes #123
EOF
)"

# Open editor for commit message
git commit

# Amend last commit (only if not pushed!)
git commit --amend --no-edit
```

### 4. Verify Signature Locally
```bash
# Show signature of last commit
git log -1 --show-signature

# Show signatures for last 5 commits
git log -5 --show-signature --oneline

# Check signature status (G=good, N=no verification)
git log --format="%h %G? %s" -5
```

### 5. Push to Remote
```bash
# Push current branch to origin
git push

# Push specific branch
git push origin branch-name

# Force push (use with caution!)
git push --force-with-lease origin branch-name

# Push and set upstream
git push -u origin branch-name
```

### 6. Verify Signature on GitHub
```bash
# Using GitHub CLI
gh api repos/OWNER/REPO/commits/COMMIT_SHA --jq '.commit.verification'

# Example for this repo
gh api repos/ey-org/ey-ai-art-census-mcp-server/commits/442fbcc \
  --jq '{verified: .commit.verification.verified, reason: .commit.verification.reason}'
```

---

## Complete Example: Typical Workflow

```bash
# 1. Check what you changed
git status
git diff src/application/tools/population-tool.ts

# 2. Stage your changes
git add src/application/tools/population-tool.ts
git add build/application/tools/population-tool.js

# 3. Commit with a good message (auto-signed)
git commit -m "$(cat <<'EOF'
Fix MCP tool schema validation error

Extract actual object schema from zodToJsonSchema output to ensure
inputSchema.type is 'object' at the root level, as required by MCP protocol.

Changes:
- Extract schema from definitions.PopulationToolInput
- Add explanatory comments for future maintainers
- Verified with live MCP server testing

Fixes inputSchema validation for tools/list endpoint.
EOF
)"

# 4. Verify it's signed
git log -1 --show-signature

# 5. Push to remote
git push origin mjp/enable-template

# 6. Verify on GitHub
gh api repos/ey-org/ey-ai-art-census-mcp-server/commits/HEAD \
  --jq '.commit.verification'
```

---

## Common Scenarios

### Quick Commit (One-Liner)
```bash
git add -u && git commit -m "Fix bug in population tool" && git push
```

### Commit Only Specific Files
```bash
git add src/index.ts src/server.ts
git commit -m "Refactor server initialization"
git push
```

### Fix Last Commit Message (Before Push)
```bash
git commit --amend -m "New message"
git push --force-with-lease
```

### Add More Changes to Last Commit (Before Push)
```bash
git add forgotten-file.ts
git commit --amend --no-edit
git push --force-with-lease
```

### Check Recent Commits
```bash
# Last 5 commits with signatures
git log -5 --oneline --show-signature

# Pretty format with dates
git log -5 --pretty=format:"%h %ad | %s [%an]" --date=short

# Graph view
git log --oneline --graph --all -10
```

---

## Troubleshooting

### "No signature" warning locally
This is normal! Local verification needs an allowed_signers file.
The important thing is that **GitHub shows "Verified"**.

### Signature not verified on GitHub
1. Check SSH key is added as **signing key** (not just authentication):
   ```bash
   gh ssh-key list
   gh api user/ssh_signing_keys
   ```

2. Add signing key if missing:
   ```bash
   gh ssh-key add ~/.ssh/id_ed25519.pub --type signing --title "My Signing Key"
   ```

### Wrong email in commit
```bash
# Check your email
git config user.email

# Update if needed
git config --global user.email "matt.perrins@ey.com"
```

### Need to sign old commits
```bash
# Sign all commits from master to HEAD
git filter-branch -f --commit-filter 'git commit-tree -S "$@"' master..HEAD

# Force push
git push --force-with-lease
```

---

## Best Practices

1. ✅ **Always pull before pushing** to avoid conflicts
2. ✅ **Write meaningful commit messages** (what + why)
3. ✅ **Commit often** with logical, atomic changes
4. ✅ **Verify signature** on GitHub after first push
5. ✅ **Never force push to main/master** unless absolutely necessary
6. ✅ **Use `--force-with-lease`** instead of `--force` (safer)

---

## Quick Reference Card

| Task | Command |
|------|---------|
| Stage files | `git add file1 file2` |
| Commit | `git commit -m "message"` |
| Push | `git push` |
| Status | `git status` |
| Diff | `git diff` |
| Log | `git log -5 --oneline` |
| Check signature | `git log -1 --show-signature` |
| Amend last commit | `git commit --amend` |
| Force push (safe) | `git push --force-with-lease` |

---

## Your Commits Are Now Signed! 🔐

All commits you make will automatically include your SSH signature and show as **"Verified"** on GitHub.
