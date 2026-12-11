export default function BodyScriptV7({ p }) {
  return (
    <script dangerouslySetInnerHTML={{ __html: "\n    document.addEventListener('DOMContentLoaded', function () {\n\n        const currentUrl = new URL(window.location.href);\n        const therapistId = currentUrl.searchParams.get('id');\n\n        // No therapist ID on the current page\n        if (!therapistId) {\n            return;\n        }\n\n        /*\n         * Polylang language switcher\n         */\n        document.querySelectorAll('.lang-item a').forEach(function (link) {\n\n            try {\n                const languageUrl = new URL(link.href, window.location.origin);\n\n                // Keep the therapist ID\n                languageUrl.searchParams.set('id', therapistId);\n\n                link.href = languageUrl.toString();\n\n            } catch (error) {\n                console.log('Polylang therapist ID error:', error);\n            }\n\n        });\n\n    });\n    " }} />
  );
}
