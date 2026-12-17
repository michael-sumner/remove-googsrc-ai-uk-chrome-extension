# Written for people, run by tests. @auto scenarios are executed by tests/behaviours/address-bar.test.mjs.
Feature: Clean address bar after a link opens
  Links on Google results carry googsrc=ai-uk. When one opens, the address bar should not show it,
  so people can copy and share a clean URL. The page itself still loads with the parameter.

  @auto
  Scenario: A link that opens a new tab ends with a clean address bar
    Given the extension is installed
    And I am on "/google"
    When I click the link "new tab"
    Then a new tab opens on the destination
    And its address bar has no googsrc parameter

  @auto
  Scenario: A link that opens in the same tab ends with a clean address bar
    Given the extension is installed
    And I am on "/google"
    When I click the link "same tab"
    Then the page navigates to the destination
    And its address bar has no googsrc parameter

  @auto
  Scenario: A link with no opener ends with a clean address bar
    Given the extension is installed
    And I am on "/google"
    When I click the link "new tab, no opener"
    Then a new tab opens on the destination
    And its address bar has no googsrc parameter

  @auto
  Scenario: A link opened with a modifier key ends with a clean address bar
    Given the extension is installed
    And I am on "/google"
    When I click the link "same tab" holding the modifier key
    Then a new tab opens on the destination
    And its address bar has no googsrc parameter

  @auto
  Scenario: A script that opens a window ends with a clean address bar
    Given the extension is installed
    And I am on "/google"
    When I press the button "window.open"
    Then a new tab opens on the destination
    And its address bar has no googsrc parameter

  @auto
  Scenario: A script that opens a popup window ends with a clean address bar
    Given the extension is installed
    And I am on "/google"
    When I press the button "window.open popup"
    Then a new tab opens on the destination
    And its address bar has no googsrc parameter

  @auto
  Scenario: The destination still loads with the parameter
    Given the extension is installed
    And I am on "/google"
    When I click the link "new tab"
    Then a new tab opens on the destination
    And the server received the googsrc parameter
    And the page saw the googsrc parameter when it loaded

  @auto
  Scenario: Other parameters and the fragment stay
    Given the extension is installed
    And I am on "/google"
    When I click the link "other params and hash"
    Then a new tab opens on the destination
    And its address bar keeps the other parameters and the fragment

  @auto
  Scenario: A different googsrc value stays
    Given the extension is installed
    And I am on "/google"
    When I click the link "different value"
    Then a new tab opens on the destination
    And its address bar still has the parameter

  @auto
  Scenario: A look-alike parameter name stays
    Given the extension is installed
    And I am on "/google"
    When I click the link "look-alike name"
    Then a new tab opens on the destination
    And its address bar still has the parameter

  @auto
  Scenario: A page without the parameter is left alone
    Given the extension is installed
    And I am on "/google"
    When I click the link "no parameter"
    Then a new tab opens on the destination
    And its address bar has no query at all

  @auto
  Scenario: The back button goes to the page I came from
    Given the extension is installed
    And I am on "/google"
    When I click the link "same tab"
    And I go back
    Then I am on "/google"

  @auto
  Scenario: A frame keeps its own address
    Given the extension is installed
    And I am on "/frame"
    Then the frame address still has the googsrc parameter
    And the top address bar is unchanged

  @auto
  Scenario: Without the extension the parameter stays
    Given the extension is not installed
    And I am on "/google"
    When I click the link "new tab"
    Then a new tab opens on the destination
    And its address bar still has the parameter
