## 💪 Contributions

- Contributions to this project should be transparent and simple.

## 📋 Pull Requests

> Pull Requests are always welcome.
> Even if you are new, you can review some [pull requests](https://github.com/Ganyu-Studios/stelle-music/pulls?q=is%3Apr+is%3Aopen+label%3A"good+first+issue") for a guide.

## ⚙️ Bug Fixes

1. Fork the repo and create your branch from `dev`.
2. First, install the dependencies with `bun install`.
3. Make your code change.
4. Try to be clear and concise as possible.
5. Open a PR (If it is possible)

## Lint & format

- `bun run lint` runs `veslint` over `src` and `tests` with `veslint.config.json`; `bun run lint:fix` applies its fixes.
- `bun run format` and `bun run format:check` run `oxfmt`, which owns layout and import order.
- `veslint.config.json` is the resolved form of the former `eslint.config.mjs`. To regenerate it, temporarily install `eslint`, `typescript-eslint`, `@marcrock22/eslintcf` and `@slipher/eslint-plugin`, run `bunx @marcrock22/veslint --print-config src`, and keep the `rules`, `linterOptions` and `languageOptions` sections of its single `configs` entry. Then drop the rules set to `0` (this static config inherits no presets that could re-enable them) and write the remaining severities as `"error"` or `"warn"`. `ignores` keeps `src/generated` out of the lint.

## 🐛 Issues

By using github for bugs and implementations. It is recommended to make a clear description with the necessary steps to reproduce the issue.

## 🐐 License

Everything must be in order with the [LICENSE](/LICENSE) of the repository.
