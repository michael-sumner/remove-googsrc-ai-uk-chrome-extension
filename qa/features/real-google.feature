# Run by an agent with the Aside browser, see qa/README.md. Needs the extension loaded in Aside.
Feature: Real Google results
  The fixture site proves the logic. Real google.com proves the extension works on the live page,
  where links are rewritten by Google scripts and open in new tabs.

  @agent @rubric:R1,R2
  Scenario: A result opened in a new tab shows a clean address bar
    Given I run `qa/aside/run.mjs --live`
    When I search Google for "weather" and open the first result in a new tab
    Then the agent judges that the new tab address bar has no googsrc=ai-uk and the page rendered fully

  @agent @rubric:R2,R3
  Scenario: Clicking a result does not flash or reload the page
    Given I run `qa/aside/run.mjs --live`
    When I open a result and watch the tab while it loads
    Then the agent judges that the page loads once, with no second navigation, flash or blank frame

  @agent @rubric:R4
  Scenario: The extension asks for no more than it needs
    Given I open the extension details page in the browser
    When I read the permissions listed
    Then the agent judges that the only access asked for is reading and changing pages on websites, with no other permission
