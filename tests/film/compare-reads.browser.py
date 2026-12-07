"""Run against the local Vite preview with Playwright for Python and Chromium."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


def compare(browser, width, height):
    phone = width < 700
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=phone)
    page.route("https://fonts.**", lambda route: route.abort())
    page.goto(os.getenv("FILM_ORIGIN", "http://127.0.0.1:5174") + "/film-room")
    page.get_by_role("link", name="Compare Smash replays").click()
    slider = page.get_by_role("slider")
    fields = page.locator(".reads-pair svg")
    visible = page.locator(".reads-pair figure:visible")
    button = lambda name: page.get_by_role("button", name=name, exact=True)
    assert visible.count() == (1 if phone else 2)
    button("CB · Cornerback").click()
    assert "still match" in page.get_by_role("status").inner_text()
    assert "Drive" not in page.locator("article").inner_text()
    button("Play").click()
    page.wait_for_function("document.querySelector('input[type=range]').value > 500")
    button("Pause").click()
    slider.fill("1200")
    frame = fields.evaluate_all("(nodes) => nodes.map(n=>n.innerHTML)")
    slider.fill("2100")
    slider.fill("1200")
    assert frame == fields.evaluate_all("(nodes) => nodes.map(n=>n.innerHTML)")
    for player in ["H", "C", "QB", "CB", "S"]:
        tokens = fields.locator(f'[data-player="{player}"]')
        assert (tokens.nth(0).inner_html() != tokens.nth(1).inner_html()) == (player == "CB")
    if phone:
        hold = button("Hold to compare")
        hold.focus()
        page.keyboard.down("Space")
        assert "Replay B" in visible.inner_text()
        page.keyboard.up("Space")
        assert "Replay A" in visible.inner_text()
        hold.scroll_into_view_if_needed()
        bounds = hold.bounding_box()
        finger = {"x": bounds["x"] + 15, "y": bounds["y"] + 15}
        touch = page.context.new_cdp_session(page)
        touch.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":[finger]})
        assert "Replay B" in visible.inner_text()
        touch.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
        assert "Replay A" in visible.inner_text()
        button("Show replay B").tap()
        assert "Replay B" in visible.inner_text()
        assert slider.input_value() == "1200"
    button("S · Safety").click()
    assert "You marked S" in page.get_by_role("status").inner_text()
    assert visible.locator("line").count() == visible.count()*2
    evidence = os.getenv("FILM_EVIDENCE")
    if evidence:
        path = Path(evidence) / f"comparison-{width}.png"
        path.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=path, full_page=True)
    button("Try again").click()
    assert slider.input_value() == "0"
    assert visible.locator("line").count() == 0
    slider.fill("1600")
    visible.first.locator('[data-player="CB"]').click()
    assert "Correct" in page.get_by_role("status").inner_text()
    page.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM", "chromium"),
                                         args=["--no-sandbox"])
    compare(browser, 1280, 900)
    compare(browser, 390, 844)
    print("Desktop and touch viewport comparison passed")
