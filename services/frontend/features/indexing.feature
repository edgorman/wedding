Feature: Search engines

  Rule: SEO-1 Only the real site may be indexed

    Scenario Outline: A robot reads robots.txt
      When a robot opens /robots.txt on the <site> site
      Then indexing is <indexing>

      Examples:
        | site       | indexing |
        | production | allowed  |
        | staging    | refused  |
