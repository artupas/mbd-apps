<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title inertia>{{ config('app.name', 'MBD Basket') }}</title>
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body class="bg-[#FAF9F6] text-[#14213D] antialiased selection:bg-[#C2410C]/15 selection:text-[#C2410C]">
        @inertia
    </body>
</html>
