---
title: "Too many table row actions? Show 3, put the rest in a menu"
description: "Eight buttons in every row bury your table. Turn words into icons, keep three, move five into a menu and name each icon. Live demo and React code."
date: "2026-12-14"
author: "Ali Furqan"
canonical: "https://kodeui.com/blog/table-row-actions"
slug: "table-row-actions"
site_name: "KodeUI"
lang: "en"
og_image_alt: "Too many buttons in every row? Before: an orders table with eight colored buttons per row. After: three icons and a three-dots menu."
tags: ["table row actions", "overflow menu", "icon buttons", "tooltips", "React"]
---

Our orders table had eight buttons in every row: View, Edit, Delete, Copy, Export, Share, Message and Archive. On a narrow screen, half of them didn't fit, and the customer's name had no room at all.

Three moves fix a row like that. Turn the words into icons. Keep three and put the other five in a menu. Then give each icon its name back in a tooltip. In the demo below, the actions column shrinks from 637 pixels to 208, and all eight actions still work.

The three moves come from [a reel by UX Movement](https://www.instagram.com/reel/DggE2EKtjI0/). The demo, the code and the warnings are ours.

> **Key Takeaways**
>
> - Keep the few actions people use most in the row. We keep three. Nobody has proved a perfect number.
> - Use the menu only when three or more actions are left over.
> - Tooltips don't show up on phones, so give phone users the words in the menu.
> - Keep Delete away from Edit, and always offer an undo.

## Try the four versions

Click through them. The green line measures the actions column. Then delete an order and take it back.

<!-- demo:row-actions -->
![The finished row: plant photo, customer, plant and price, then three icon buttons and a three-dots button](row-menu.webp)
<!-- /demo -->

Here's what the green line shows on a desktop screen. The buttons are 40 pixels tall in every version.

| Version | Actions column | Words in four rows |
|---|---|---|
| 8 words | 637 px | 32 |
| 8 icons | 388 px | 0 |
| 3 icons + menu | 208 px | 0 |

That's 67% less width, and the space goes back to the order itself.

## Why eight buttons fail

![An old orders page with eight filled buttons in eight colors on every row: View, Delete, Edit, Copy, Export, Share, Message, Archive](before-eight-buttons.webp)

We built this page ugly on purpose. It shows 11 orders with eight buttons each. That's 88 buttons in eight colors, and all of them are louder than the customer's name.

Before you redesign anything, ask who needs all eight. Someone who packs orders may only need View and Message. Take out what a person never uses, then redesign the rest.

## Step 1: Turn the words into icons

An icon button is 40 pixels wide. Our "Message" button was more than twice that. Here's the same table on a screen 540 pixels wide, in all three versions.

<figure class="trio">
<img src="row-words.webp" alt="With words, four buttons fit in the row and the fifth is cut off">
<img src="row-icons.webp" alt="With icons, all eight buttons fit, but there is no room for the customer">
<img src="row-menu.webp" alt="With three icons and a menu, the customer, plant and price fit too">
</figure>

With words, four buttons fit and the fifth is cut off. With icons, all eight fit, but the customer is still missing. Only the last version has room for the name, the plant and the price.

**Pick icons people already know.** An eye for view, a pencil for edit and a trash can for delete are safe bets. Be careful with the rest. Nielsen Norman Group says [only a few icons](https://www.nngroup.com/articles/icon-usability/) are understood by almost everyone. IBM's design system, Carbon, says people [learn better from text alone](https://carbondesignsystem.com/components/button/usage/) than from icons alone.

So test it. Cover the label and ask a friend what the icon does. If they have to guess, the action goes in the menu, where it keeps its word.

**Shrink the word and keep the button big.** The web accessibility rules ask for [at least 24 by 24 pixels](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), with some exceptions. Apple asks for [44 by 44 points](https://developer.apple.com/design/human-interface-guidelines/buttons). Ours are 40 by 40, with 8 pixels between them.

## Step 2: Keep three, put five in a menu

![The three-dots menu is open on one row and lists Copy, Export, Share, Message and Archive, each with its word](step-2-overflow-menu.webp)

Eight icons in a row are still eight things to look at. Keep the ones people use on most visits. The others go behind a three-dots button, with their words next to them.

Not sure which ones to keep? Count the clicks for two weeks.

| Action | Where | Why |
|---|---|---|
| View, Edit | In the row | People use them on most visits |
| Delete | In the row, with a gap | Everyone knows the trash can, but a slip costs a lot |
| Copy, Export, Share, Message, Archive | In the menu | Used now and then, and clearer as words |

**Three is our pick.** The experts don't agree on a number. Nielsen Norman Group says buttons in the row can work when you have [just one or two](https://www.nngroup.com/articles/data-tables/). GitHub's design guide starts with everything in the menu and [pulls out one at most](https://primer.style/product/components/data-table/). We looked for a study that tests three buttons plus a menu and didn't find one.

**Skip the menu for leftovers.** If only one or two actions would go inside, Carbon says to [keep them in the row](https://carbondesignsystem.com/components/data-table/usage/) as icon buttons.

**The menu has a price.** People are [less likely to find or use](https://www.nngroup.com/articles/contextual-menus-guidelines/) what's inside it, and every action now takes a second click. The team behind Apache NiFi moved all its row icons into a menu, then opened [a ticket about that extra click](https://issues.apache.org/jira/browse/NIFI-13520). So never hide the thing people came to do.

## Step 3: Give each icon its name back

![A tooltip that says Edit sits right above the pencil icon](step-3-tooltip.webp)

A tooltip is the small label that shows up when you point at an icon. A good one follows four rules:

1. **It works with the mouse and the Tab key.** It stays open while the pointer is on it, and Escape closes it. [The accessibility rules](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) ask for both when a tooltip covers something.
2. **It waits a moment, then keeps up.** Ours waits about half a second the first time. Move to the next icon and the next name shows right away.
3. **It has a backup on phones.** Tooltips [normally don't work on touchscreens](https://www.nngroup.com/articles/tooltip-guidelines/). On a phone, our menu lists all eight actions in words. Open this page on yours and tap the dots.
4. **It isn't the button's only name.** Screen readers need a name in the code, and it should say which row it belongs to: "Delete order 1042". W3C gives [the same advice](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/) for lists with repeated buttons.

## Put Delete where nobody hits it by accident

In our first version, Delete sat right between View and Edit. You can see it in the screenshots above. One small slip and the order is gone. Nielsen Norman Group calls [putting harmful and harmless actions close together](https://www.nngroup.com/articles/proximity-consequential-options/) one of the top ten design mistakes in apps.

We changed three things for the demo:

- **Distance.** Delete comes after Edit, with a 20-pixel gap on each side.
- **Undo.** The order disappears right away, and an Undo button shows up.
- **Last in the phone menu.** Nobody taps it on the way to something else.

Ask "Are you sure?" only when there's no way back. People [stop paying attention](https://www.nngroup.com/articles/confirmation-dialog/) to warnings they see all day. If your Delete can't be undone, move it to the end of the menu, where it has its word. Carbon [doesn't allow](https://carbondesignsystem.com/components/button/usage/) icon-only danger buttons at all.

## Copy the code

This is the finished row for React and Tailwind CSS. It uses [Radix](https://www.radix-ui.com/primitives) for the menu and the tooltips, and [Lucide](https://lucide.dev) for the icons. Both are free.

```bash
npm install radix-ui lucide-react
```

```tsx
'use client'
import type { ReactNode } from 'react'
import { DropdownMenu, Tooltip } from 'radix-ui'
import { Archive, Copy, Ellipsis, Eye, MessageCircle, Pencil, Share2, Trash2, Upload } from 'lucide-react'

const MAIN = [['View', Eye], ['Edit', Pencil], ['Delete', Trash2]] as const
const MORE = [['Copy', Copy], ['Export', Upload], ['Share', Share2], ['Message', MessageCircle], ['Archive', Archive]] as const

// phones have no hover, so no tooltips: there the menu lists all eight in words, Delete last
const menuItems = () =>
  typeof window !== 'undefined' && matchMedia('(hover: none)').matches ? [MAIN[0], MAIN[1], ...MORE, MAIN[2]] : MORE

const button = 'grid size-10 place-items-center rounded-xl text-zinc-700 hover:bg-zinc-100 data-[state=open]:bg-zinc-200'

function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={6} className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white">
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

// name says which row this is, for example "order 1042"
export function RowActions({ name, onAction }: { name: string; onAction: (action: string) => void }) {
  return (
    <div className="flex gap-2">
      {MAIN.map(([label, Icon]) => (
        <Tip key={label} label={label}>
          <button type="button" className={label === 'Delete' ? `${button} mx-3` : button} aria-label={`${label} ${name}`} onClick={() => onAction(label)}>
            <Icon size={20} aria-hidden />
          </button>
        </Tip>
      ))}
      <DropdownMenu.Root>
        <Tip label="More actions">
          <DropdownMenu.Trigger className={button} aria-label={`More actions for ${name}`}>
            <Ellipsis size={20} aria-hidden />
          </DropdownMenu.Trigger>
        </Tip>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={6} className="min-w-48 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-zinc-200">
            {menuItems().map(([label, Icon]) => (
              <DropdownMenu.Item key={label} onSelect={() => onAction(label)}
                className="flex h-11 items-center gap-3 rounded-lg px-3 outline-none data-[highlighted]:bg-zinc-100">
                <Icon size={18} aria-hidden /> {label}
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}
```

Put one `Tooltip.Provider` around your table, then drop the buttons in the last cell:

```tsx
<Tooltip.Provider delayDuration={400} skipDelayDuration={300}>
  {/* your table */}
  <td><RowActions name={`order ${order.id}`} onAction={(action) => run(action, order)} /></td>
</Tooltip.Provider>
```

We ran this in a small test app with React 19.3 and Radix 1.8. The tooltip, the arrow keys, Escape and the phone menu all worked, and the focus went back to the dots when the menu closed.

Want Claude to do it in your own table? Paste this:

```text
Look at the actions column in my table. List every action and tell me which three people use most.
Keep those three as 40px icon buttons with 8px gaps. Move the others into a three-dots menu with an icon and a word each.
Put extra space around Delete and add an undo.
Show a tooltip with the action's name on hover and on keyboard focus.
Give every button a name that includes its row, like "Delete order 1042".
On touchscreens, list all the actions in the menu, with Delete last.
Open the menu in a portal so the table can't cut it off.
```

## When to leave the words alone

This fix isn't for every table. Keep words when:

- **You only have one or two actions.** "Edit" is clearer than a pencil, and it fits.
- **People work on many rows at once.** Use checkboxes and put one set of buttons above the table.
- **Your actions are unusual.** There's no icon for "Send to warehouse B" that people will know.

## Questions people ask

### Should the menu repeat the buttons that are already in the row?

On a desktop, it doesn't have to. On a phone, yes, because the menu is the only place where the names show up. The team behind Elastic's tables chose to [list every action in the menu](https://github.com/elastic/eui/discussions/4326) everywhere.

### Why is my menu cut off in the last row?

The table scrolls, so the browser cuts off anything that hangs over its edge. [Red Hat had this bug](https://bugzilla.redhat.com/show_bug.cgi?id=1723254) in OpenShift. Open the menu outside the table, at the end of the page. That's what `DropdownMenu.Portal` does in the code above.

### Can I show the buttons only when someone points at the row?

Better not. GitLab's design system says row actions should be [visible at all times](https://design.gitlab.com/components/table/). On a phone, there's no pointing, so the buttons would never show up.

## Try it on your worst table

Find the table in your app with the most buttons and start with one question: which three would people miss on day one? Keep those.

KodeUI is our free kit of design components that Claude can install. This row isn't in it yet. If you want it there, [ask for it on GitHub](https://github.com/furqan4545/kodeui/issues).

## Sources and credits

We wrote this with Claude Code, from our own demo. We opened every linked source on 14 December 2026.

The screenshots use [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) by Bilal Gürşen and [Hugeicons](https://hugeicons.com) (MIT). The plant photos are from Wikimedia Commons, cropped: [monstera](https://commons.wikimedia.org/wiki/File:Monstera_deliciosa_Swiss_Cheese_Plant_%E1%83%9B%E1%83%9D%E1%83%9C%E1%83%A1%E1%83%A2%E1%83%94%E1%83%A0%E1%83%90.JPG) by Lazaregagnidze, [cactus](https://commons.wikimedia.org/wiki/File:Cactus-plant-pot-stand-1599155636.jpg) by Ukman12345, [olive tree](https://commons.wikimedia.org/wiki/File:%27Olea_europaea%27_Olive_at_Capel_Manor_College_Gardens_Enfield_London_England.jpg) by Acabashi, [aloe](https://commons.wikimedia.org/wiki/File:Aloe_brevifolia_in_pot_by_Sankar.jpg) by Sankar 1995 ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), [purple orchid](https://commons.wikimedia.org/wiki/File:Pot_Orchid_%28124213019%29.jpeg) by Timm Schoof ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)) and [snake plant](https://commons.wikimedia.org/wiki/File:Sansevieria_in_pot.jpg) by Mokkie (public domain).
