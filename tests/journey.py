from playwright.sync_api import expect


def check(p, out, width):
    l = p.locator
    expect(l("#type")).to_contain_text("Total")
    expect(l("#civil")).to_contain_text("America/Toronto")
    assert "zone=America%2FToronto" in l("#clock").get_attribute("href")
    p.screenshot(path=out / f"{width}.png")
    l("#examples button").nth(1).click()
    expect(l("#amount")).to_contain_text("98.4%")
    l("#slide").fill("0")
    expect(l("#amount")).to_contain_text("0%")
    l("#peak").click()
    expect(l("#amount")).to_contain_text("98.4%")
    l("#examples button").nth(4).click()
    expect(l("#type")).to_contain_text("Annular")
    p.goto(l("#share").get_attribute("href"))
    p.reload()
    expect(l("#type")).to_contain_text("Annular")
    l("#filter").select_option("Total")
    l("#find").fill("Vancouver")
    l("#matches button").first.click()
    expect(l("#place")).to_contain_text("Vancouver")
    l("#play").click()
    expect(l("#play")).to_have_text("Pause")
    l("#play").click()
