# Signing In

Content Studio lives at **content.kharis.org**. Accounts are created by invitation only. There is no sign-up page, and nobody can give themselves access.

<Screenshot name="sign-in" alt="Content Studio sign-in screen: the dove, the Content Studio wordmark, and the email and password fields beneath it" />

## Signing in

Enter the email address you were invited with and your password, then press **Sign in**. The eye icon in the password field shows what you've typed.

The sign-in screen is always dark, whichever theme you use inside the studio. Once you are in, the **Dark mode** / **Light mode** button at the bottom of the sidebar switches themes, and the studio remembers your choice on that device.

::: tip Need an account?
Ask a super admin to invite you. When they send the invite they also set your role, and if you are a branch admin they pick which branches you can edit. See [Users](/administration/users).
:::

## Accepting an invitation

An invitation arrives by email with a link to choose a password. The link opens a **Choose a password** screen showing the account it belongs to.

<Screenshot name="set-password" alt="The Choose a password screen showing the account email, a new password field and a confirm field" />

| Field            | Notes                 |
| ---------------- | --------------------- |
| New password     | At least 8 characters |
| Confirm password | Must match exactly    |

Press **Save password** and you are taken straight into the studio. Password reset emails use the same screen.

## Forgotten your password

You don't need to ask anyone. Press **Forgotten your password?** under the sign-in form, type your email address, and press **Email me a reset link**.

The email contains a link to the **Choose a password** screen. Pick a new password and you are signed in.

<Screenshot name="forgot-password" alt="The Reset your password screen, with one email field and an Email me a reset link button" />

::: tip The screen never says whether an account exists
Whatever address you type, you get the same answer: _if that address has a studio account, a reset link is on its way_. That is deliberate — it means nobody can use this screen to find out who has an account. If no email arrives, check the spelling and your spam folder.
:::

A super admin can also send you one from [Users](/administration/users), which is useful if you no longer have access to the inbox the account was invited with.

If you press the button several times in quick succession you'll be asked to wait a moment before trying again.

## If the link doesn't work

Links expire, and each one can only be used once. An old or already-used link shows **This link doesn't work**, with **Email me a new link** underneath — press it and ask for a fresh one. Always use the newest email.

## No access

If your account exists but has no role yet, you'll see **No access** after signing in. Ask a super admin to give you a role.

<Screenshot name="waiting-for-access" alt="The No access screen with Check again and Sign out buttons" />

Once they have, press **Check again**. There's no need to sign out and back in.

## We couldn't check your access

Each time the studio opens, it checks who you are and what you can do. If that check fails, you'll see **We couldn't check your access**. Press **Try again**. The studio never falls back to showing more than your role allows.

## Signing out

Use the sign-out button at the bottom of the sidebar, next to your email address and the theme toggle.
