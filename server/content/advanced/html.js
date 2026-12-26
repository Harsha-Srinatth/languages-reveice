import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('form-errors', 'A form shows "Something is wrong" in red at the top. How do you build errors that everyone can use?',
    'Put a clear text next to each wrong field, connect it with `aria-describedby`, set `aria-invalid="true"`, and move the focus to the first wrong field.',
    ['Red alone is not enough. Some people do not see the colour, and a screen reader does not read it. The text must say how to fix it: "Enter a date after today", not "Invalid".',
      'Check a field when the user leaves it, not with every letter. Nobody wants to see "invalid email" after typing the first letter. Once it is marked as wrong, check it while typing, so that the message goes away at once.',
      'The browser can already do a lot with `required`, `type` and `pattern`. `setCustomValidity` adds your own rules. The server must check everything again, because anyone can send a request without your page. Never empty the form after an error.'],
    flow([['Send', ''], ['Errors?', 'text next to each field'], ['Focus', 'first wrong field'], ['User types', 'message goes away']]),
    ['What connects an error text with its field for a screen reader?', 'aria-describedby with the id of the text', 'Putting the text in a red box', 'A title on the form', 'The text is then read together with the field.'],
    `<label for="mail">Email</label>
<input id="mail" name="email" type="email" required
       autocomplete="email" aria-invalid="true" aria-describedby="mail-error">
<p id="mail-error">Enter an email with an @, like asha@example.com.</p>`),
  Q('csp', 'What is a Content Security Policy, and how do you add one to an existing site?',
    'It is a header that tells the browser which scripts, styles and images are allowed. If an attacker gets a script into your page, it does not run.',
    ['It is the second wall, not the first. You still have to escape what users write.',
      'A list of allowed domains is weak, because many large domains also host scripts that attackers can use. Better: give each allowed script a random `nonce` that is new for every page load.',
      'Start with `Content-Security-Policy-Report-Only`. Nothing is blocked, but the browser reports what would be. Collect this for some weeks, fix the inline scripts and `onclick` attributes, and then switch it on. `frame-ancestors` also prevents other sites from putting your page in a frame.'],
    table(['Rule', 'Meaning'], [["default-src 'self'", 'Only from my own site'], ["script-src 'nonce-r4nd0m'", 'Only scripts with this nonce'], ["frame-ancestors 'none'", 'Nobody may embed the page']]),
    ['How do you introduce a policy without breaking the site?', 'Use Report-Only first and read the reports', 'Allow everything with a star', 'Switch it on for new pages only', 'You see what would be blocked, while everything still works.'],
    `<!-- Header:
Content-Security-Policy: default-src 'self'; script-src 'nonce-r4nd0m'; object-src 'none'; base-uri 'none'
-->
<script nonce="r4nd0m">startApp();</script>   <!-- runs -->
<script>stealCookies();</script>              <!-- blocked: no nonce -->
<img src="x" onerror="stealCookies()">        <!-- blocked too -->`),
  Q('combobox', 'How do you build a search box with suggestions that also works with a keyboard and a screen reader?',
    'Use an `<input role="combobox">` with a list. The focus stays in the input, and `aria-activedescendant` says which suggestion is marked.',
    ['First ask: is `<input list>` with `<datalist>` enough? It is built in and needs no JavaScript. But you can hardly style it.',
      'Keys: down and up move the mark, Enter takes it, Escape closes the list, and typing goes on as usual. If the focus moved into the list, people could no longer type.',
      'Tell people how many results there are with a quiet `role="status"` text. Set `aria-expanded` when the list opens. Test with a real screen reader, because the rules on paper and the behaviour differ. A tested library such as React Aria saves you weeks.'],
    table(['Attribute', 'Says'], [['role="combobox"', 'Input with suggestions'], ['aria-expanded', 'Is the list open?'], ['aria-controls', 'Which list?'], ['aria-activedescendant', 'Which one is marked?']]),
    ['Where is the keyboard focus while the user moves through the suggestions?', 'In the input', 'On the marked suggestion', 'On the list', 'So the user can go on typing. The mark is only announced.'],
    `<label for="city">City</label>
<input id="city" role="combobox" autocomplete="off" aria-autocomplete="list"
       aria-expanded="true" aria-controls="cities" aria-activedescendant="c2">
<ul id="cities" role="listbox" aria-label="Cities">
  <li id="c1" role="option" aria-selected="false">Pune</li>
  <li id="c2" role="option" aria-selected="true">Puri</li>
</ul>
<p role="status">2 results</p>`),
  Q('lcp-hunt', 'The largest picture of your page appears after 5 seconds. How do you find out why?',
    'Split the time into four parts: server answer, start of loading, loading, and drawing. Then fix the longest one.',
    ['This measure is called Largest Contentful Paint. Good is up to 2.5 seconds for 75% of the visits.',
      'Often the picture itself is not too big. The browser just finds it too late: it is set by CSS or JavaScript, or it has `loading="lazy"`. Put it into the HTML as a normal `<img>` with `fetchpriority="high"`.',
      'Look at real users, not only at your fast laptop. Lab tools such as Lighthouse show a possible cause, and field data shows whether people have the problem. Test with slow network and a cheap phone. Also check whether the text or the picture is the largest element. It can differ between phone and desktop.'],
    bars([['server answer', 0.8], ['found too late', 2.9], ['loading', 1.0], ['drawing', 0.3]], ' s', 'Here the picture is found too late.'),
    ['The main picture has loading="lazy". What does this do to its loading time?', 'It starts later, because the layout must be known first', 'It gets smaller', 'Nothing, because it is visible at once', 'Lazy pictures wait until the browser knows that they are near the visible area.'],
    `<!-- Found late: only visible in the CSS file -->
<div class="hero"></div>

<!-- Found at once -->
<img src="/hero-800.avif" srcset="/hero-800.avif 800w, /hero-1600.avif 1600w" sizes="100vw"
     width="1600" height="900" fetchpriority="high" alt="Trains at Pune station">`),
  Q('safe-iframe', 'You must show a payment form or a widget from another company. How do you do this safely?',
    'Put it in an `<iframe>` with `sandbox` and only the rights it needs. Talk to it with `postMessage`, and always check who is speaking.',
    ['A script from the other company would run as part of your page. It could read every field and every cookie that scripts can see. A frame from another origin cannot.',
      '`sandbox` without a value forbids almost everything. Then you give single rights back. If your own content is inside, never allow `allow-scripts` and `allow-same-origin` together. The content could then remove the sandbox itself.',
      'With `postMessage`, name the receiver instead of `"*"`. When receiving, compare `event.origin` with the exact address. `includes("pay.example")` would also accept `pay.example.evil.com`.'],
    vs(['<script src="other">', 'Runs as your page', 'Reads all fields', 'One hacked company = you are hacked'], ['<iframe sandbox>', 'Own origin', 'Sees only itself', 'Talks through messages']),
    ['Which check of a message is safe?', "event.origin === 'https://pay.example'", "event.origin.includes('pay.example')", "event.data.from === 'pay'", 'The sender can write anything into the data, and includes accepts look-alike addresses.'],
    `<iframe src="https://pay.example/form" title="Card payment"
        sandbox="allow-scripts allow-forms allow-same-origin"></iframe>

<script>
  addEventListener('message', (event) => {
    if (event.origin !== 'https://pay.example') return;
    if (event.data.type === 'paid') showThanks();
  });
</script>`),
];
