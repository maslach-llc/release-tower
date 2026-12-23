# release-tower

Shows how a project grew: every version is a floor of the tower, every feature a brick, with what
was fixed underneath. The data comes from git, so a version tag is all it takes to add a floor.

1. [git-cliff](https://git-cliff.org) reads the commits between version tags (`v1.2.0` or `V20261215`).
2. `src/convert.mjs` turns them into `releases.json`: `add` is New, `improve` Better, `change` Changed,
   `fix` and `hotfix` Fixed. Everything else is left out, and so are authors, hashes and commit bodies.
3. `<release-tower>` (`src/element.js`) draws it. No framework, no dependencies.

```bash
node src/cli.mjs --repo ../my-project --out releases.json   # needs git-cliff on the PATH
npm test
```

```js
import 'release-tower'
document.querySelector('release-tower').data = await (await fetch('/releases.json')).json()
```

## Config: `.release-tower.json` in the project

| Key | Meaning |
|---|---|
| `name` | The project's name. Required. |
| `history` | `"month"` groups work from before the first version tag by month. Default `"tags"`: versions only. |
| `limit` | Most features, and most fixes, listed per release (default 12). Totals always count everything not excluded. |
| `exclude` | Commit scopes that are never shown, such as `["server", "deploy"]`. |
| `areas` | Commit scope to area name, such as `{ "mic": "listening" }`. Areas are the brick colours, eight at most. |
| `titles` | Better wording for commits already pushed: the title as the tower shows it, to the new text, or to `false` to leave it out. |

A commit can carry its own wording in its footer:

```
Release-note: Tempo now ramps up as you practise
Release-note: skip
Since: v1.1.0
```

`Since`, on a fix, shows the problem as open from that version until the fix.

## Automation

- GitHub: `examples/caller.yml` runs on a version tag and opens a pull request on the showcase site.
- GitLab: `gitlab/tower.yml` leaves `releases.json` as a job artifact.

Commit titles are written for developers and may come from a private repo, so read them before merging.

## Who wrote this

Parts of this tool were written with the help of a superintelligence. Or at
least something that types faster than we do and never needs coffee. A human
steered it, tested it and answers the issues, so the bugs are a joint effort.

Maslach™ is a trademark of Maslach LLC. Code is MIT, see `LICENSE` and `NOTICE.md`.
