# Git Merge Conflicts - Quick Resolution Guide

## What Just Happened

When you see conflict markers in your files like this:

```
<<<<<<< HEAD
your changes
=======
incoming changes
>>>>>>> master
```

Git is asking you to manually choose which version to keep.

---

## Quick Resolution Steps (What We Just Did)

### 1. **Check Conflict Status**
```bash
git status
```

Output shows:
```
Unmerged paths:
  both modified:   file1.ts
  both modified:   file2.js
```

### 2. **Resolve Each Conflict**

Open each file and choose which version to keep:

**Option A: Keep Your Changes (HEAD)**
```typescript
// Before
<<<<<<< HEAD
const actualSchema = jsonSchema.definitions?.PopulationToolInput || jsonSchema;
=======
// old code
>>>>>>> master

// After (keep HEAD, remove markers)
const actualSchema = jsonSchema.definitions?.PopulationToolInput || jsonSchema;
```

**Option B: Keep Incoming Changes (master)**
```typescript
// Before
<<<<<<< HEAD
// your code
=======
const oldVersion = jsonSchema;
>>>>>>> master

// After (keep master, remove markers)
const oldVersion = jsonSchema;
```

**Option C: Keep Both (Merge Manually)**
```typescript
// Before
<<<<<<< HEAD
line1
=======
line2
>>>>>>> master

// After (keep both)
line1
line2
```

### 3. **Stage Resolved Files**
```bash
# Stage specific resolved files
git add src/file.ts build/file.js

# Or stage all resolved files
git add .
```

### 4. **Verify Resolution**
```bash
# Rebuild if needed
npm run build

# Run tests
npm test
```

### 5. **Complete the Merge**
```bash
# Commit with auto-generated merge message
git commit

# Or provide custom message (signed)
git commit -S -m "Merge branch 'master' into feature-branch

Resolved conflicts by keeping schema fixes.
All tests passing."
```

### 6. **Push**
```bash
git push origin your-branch
```

---

## Understanding Conflict Markers

```
<<<<<<< HEAD              ← Your current branch (HEAD)
Your code here
=======                   ← Separator
Incoming code here
>>>>>>> master           ← Branch you're merging from
```

**What each means:**
- `<<<<<<< HEAD`: Start of your changes
- `=======`: Separator between versions
- `>>>>>>> master`: End of incoming changes

---

## Common Scenarios

### Scenario 1: Keep All Your Changes
```bash
# For each file, remove conflict markers and keep HEAD version
vim file.ts  # or your editor

# Stage and commit
git add file.ts
git commit
```

### Scenario 2: Keep All Incoming Changes
```bash
# Use theirs strategy
git checkout --theirs file.ts
git add file.ts
git commit
```

### Scenario 3: Keep All Your Changes for Multiple Files
```bash
# Use ours strategy
git checkout --ours file1.ts file2.ts
git add file1.ts file2.ts
git commit
```

### Scenario 4: Abort the Merge
```bash
# If you want to start over
git merge --abort

# Returns to pre-merge state
```

---

## Resolution Strategies

### Using Git Commands to Auto-Resolve

**Keep all YOUR changes:**
```bash
git checkout --ours .
git add .
git commit
```

**Keep all THEIR changes:**
```bash
git checkout --theirs .
git add .
git commit
```

**Mix and match:**
```bash
git checkout --ours file1.ts   # Keep your version
git checkout --theirs file2.ts # Keep their version
# Manually edit file3.ts        # Mix both
git add .
git commit
```

---

## Complete Example: Real Conflict Resolution

```bash
# 1. You try to merge or pull
git pull origin master

# 2. Git shows conflicts
Auto-merging src/tool.ts
CONFLICT (content): Merge conflict in src/tool.ts
Automatic merge failed; fix conflicts and then commit the result.

# 3. Check what's conflicted
git status
# Shows: both modified: src/tool.ts

# 4. Open the file and see markers
vim src/tool.ts

# File content:
<<<<<<< HEAD
const actualSchema = jsonSchema.definitions?.PopulationToolInput;
=======
const schema = jsonSchema;
>>>>>>> master

# 5. Decide: Keep HEAD (your version)
# Edit file to:
const actualSchema = jsonSchema.definitions?.PopulationToolInput;

# 6. Stage the resolved file
git add src/tool.ts

# 7. Build and test
npm run build
npm test

# 8. Commit the merge
git commit -m "Merge master, keep schema fix"

# 9. Push
git push origin feature-branch
```

---

## Merge Conflict Workflow Diagram

```
[Pull/Merge] → [Conflict!] → [Edit Files] → [Remove Markers]
                                    ↓
[Push] ← [Commit] ← [Test] ← [Build] ← [Stage (git add)]
```

---

## Best Practices

1. ✅ **Pull frequently** to avoid large conflicts
2. ✅ **Commit often** on small, logical changes
3. ✅ **Review conflicts carefully** before resolving
4. ✅ **Test after resolution** to ensure nothing broke
5. ✅ **Use a merge tool** for complex conflicts:
   ```bash
   git mergetool
   ```
6. ✅ **Don't commit conflict markers** (<<<, ===, >>>)
7. ✅ **Understand what you're keeping** - don't just pick randomly

---

## Visual Studio Code / JetBrains

Most IDEs provide visual merge tools:

**VS Code:**
- Shows "Accept Current Change" / "Accept Incoming Change" buttons
- Click to automatically resolve

**JetBrains (IntelliJ, WebStorm):**
- Right-click file → Git → Resolve Conflicts
- Shows 3-way merge view

---

## Common Mistakes to Avoid

❌ **Don't do this:**
```bash
# Committing with conflict markers still in file
git add .
git commit -m "fix"
# Your code still has <<<<<<< HEAD in it!
```

❌ **Don't blindly accept one side:**
```bash
# Without understanding what you're losing
git checkout --ours .
# Might lose important changes from master
```

✅ **Do this instead:**
```bash
# Review each conflict
git status
# Open each file, understand the conflict
# Make informed decision
# Test after resolution
npm test
```

---

## Quick Reference Commands

| Task | Command |
|------|---------|
| Check conflicts | `git status` |
| Keep your version | `git checkout --ours file.ts` |
| Keep their version | `git checkout --theirs file.ts` |
| Abort merge | `git merge --abort` |
| Stage resolved file | `git add file.ts` |
| Complete merge | `git commit` |
| Visual merge tool | `git mergetool` |

---

## Troubleshooting

**Q: How do I know which version to keep?**
A: Compare both versions:
- Read the code in each section
- Consider which fix is correct
- Check commit history: `git log --oneline`
- When in doubt, keep your version (HEAD) if it's a recent fix

**Q: Can I undo a merge?**
A: Before pushing:
```bash
git reset --hard HEAD~1  # Undo last commit
```

After pushing:
```bash
git revert -m 1 <merge-commit-hash>  # Create revert commit
```

**Q: Too many conflicts, what should I do?**
A: Use rebase strategy:
```bash
git merge --abort
git rebase master  # Apply your changes on top of master
# Resolve conflicts one commit at a time
```

---

## Pro Tips

1. **Use diff tools to compare:**
   ```bash
   git diff HEAD...master file.ts
   ```

2. **Check who made the conflicting change:**
   ```bash
   git log -p file.ts
   git blame file.ts
   ```

3. **Create a backup before resolving:**
   ```bash
   git branch backup-before-merge
   ```

4. **Preview merge without doing it:**
   ```bash
   git merge --no-commit --no-ff master
   # Review changes
   git merge --abort  # Undo if needed
   ```

---

## You're All Set! 🎉

Conflicts are normal in collaborative development. With practice, you'll resolve them quickly and confidently.

**Remember:** When in doubt, ask your team or create a backup branch!
