Feature: RSVPs

  Rule: RSVP-1 A guest says whether they are coming by giving their name

    Scenario Outline: Answering
      When a guest answers "<answer>" as "Ann Smith"
      Then the response is 204
      And "Ann Smith" is recorded as <recorded>

      Examples:
        | answer | recorded   |
        | yes    | coming     |
        | no     | not coming |

  Rule: RSVP-2 An answer needs a name and a yes or no

    Scenario Outline: An incomplete answer is refused and nothing is stored
      When a guest answers "<answer>" as "<name>"
      Then the response is 400 "<message>"
      And nothing is recorded

      Examples:
        | answer | name | message                         |
        | yes    |      | name is required                |
        |        | Ann  | attending must be "yes" or "no" |

  Rule: RSVP-3 A guest may say what we should know about their food

    Scenario: Answering with a dietary need
      When a guest answers "yes" as "Ann Smith" needing "No nuts"
      Then the response is 204
      And "Ann Smith" is recorded as needing "No nuts"
