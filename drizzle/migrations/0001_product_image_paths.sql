alter table public.products drop constraint products_image_url_check;
alter table public.products add constraint products_image_url_check
  check (image_url is null or image_url ~ '^(https://|/api/media/)\S+$');