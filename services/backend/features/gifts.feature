Feature: Gifts

  Rule: GIFT-1 A gift can be reserved by one guest

    Scenario: The second guest is too late
      Given "Ann Smith" has paid for the "tree"
      When "Bob Jones" says they have paid for the "tree"
      Then the response is 409 "someone has already reserved this gift"
      And the reserved gifts are "tree"

  Rule: GIFT-2 Any number of guests can give to the honeymoon fund, from £10

    Scenario: Two guests give
      Given "Ann Smith" has paid £50 to the honeymoon fund
      When "Bob Jones" says they have paid £60 to the honeymoon fund
      Then the response is 204
      And the reserved gifts are ""

    Scenario: Too little
      When "Bob Jones" says they have paid £5 to the honeymoon fund
      Then the response is 400 "amount must be between 10 and 10000"

  Rule: GIFT-3 The couple are emailed about every claim, and a claim they can't be told of does not count

    Scenario: A claim is mailed
      When "Ann Smith" says they have paid for the "tree"
      Then the couple are emailed about "Ann Smith"

    Scenario: The email fails
      Given email is failing
      When "Ann Smith" says they have paid for the "tree"
      Then the response is 500 "internal error"
      And the reserved gifts are ""

  Rule: GIFT-4 The link in the email puts a gift back, but only once confirmed

    Scenario: Opening the link changes nothing
      Given "Ann Smith" has paid for the "tree"
      When the link in the email is opened
      Then the reserved gifts are "tree"

    Scenario: Confirming releases the gift
      Given "Ann Smith" has paid for the "tree"
      When the release is confirmed
      Then the reserved gifts are ""

  Rule: GIFT-5 The guest is emailed a receipt for a claim that counts

    Scenario: A receipt is sent
      When "Ann Smith" says they have paid for the "tree"
      Then "Ann Smith" is emailed a receipt

    Scenario: No receipt for a claim that does not count
      Given email is failing
      When "Ann Smith" says they have paid for the "tree"
      Then no receipt is sent

    Scenario: The receipt fails
      Given receipts are failing
      When "Ann Smith" says they have paid for the "tree"
      Then the response is 204
      And the reserved gifts are "tree"
