import type { MenuPage } from "@/src/session/menu"

/** Shows the menu over the game, on a page of its own. */
export const createMenuPage = (choose: (index: number) => void) => {
  const cover = document.createElement("div")
  cover.className = "menu"
  cover.hidden = true
  document.body.appendChild(cover)
  let shown: MenuPage | null = null

  return (page: MenuPage | null) => {
    if (page === shown) return
    shown = page
    cover.hidden = page === null
    cover.replaceChildren()
    if (!page) return
    cover.classList.toggle("title", page.isTitle)
    const paper = document.createElement("div")
    const title = document.createElement("h1")
    title.textContent = page.title
    const choices = page.choices.map((text, index) => {
      const button = document.createElement("button")
      button.textContent = text
      button.classList.toggle("chosen", index === page.at)
      // It never has the keyboard, which would press it a second time.
      button.addEventListener("mousedown", (event) => event.preventDefault())
      button.addEventListener("click", () => choose(index))
      return button
    })
    paper.append(title, ...choices)
    cover.append(paper)
  }
}
