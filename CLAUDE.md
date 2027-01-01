# Yasat

See `README.md` for the architecture, the tests and how to write texts in both languages.

## Every change gets a test version on the phone

The owner tries every change on a phone before it is merged. So with every pull request that changes the app:

1. Check out the branch and run `yarn install --frozen-lockfile` and `yarn build:artifact "PR <number>"`.
2. Publish `build-artifact/index.html` and `build-artifact/phone.html`, under those names, to the existing artifact "Yasat proefversie" (its link and slug are in the project memory). Always update that one, so the link stays the same.
3. If more pull requests are open, merge their branches locally (do not push that) and build that, with a label such as "PR 43 + 44". Otherwise the one replaces the other.
4. Say in the reply which start state shows the change best.

If no start state shows the change well, add one to `src/features/testlab/states.ts`.
