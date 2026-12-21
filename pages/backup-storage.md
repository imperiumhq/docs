---
title: Backup storage
lede: Send backups to Backblaze B2, Cloudflare R2, Amazon S3 or your own MinIO, so they outlive the machine they came from.
---

## How it works {#how}

Without backup storage, every backup stays on the node that runs the server. If that machine is lost, its backups go with it.

With storage set up, the node packs the backup and sends it to your bucket. The storage checks each part against its checksum as it arrives, and the panel then checks that every part is there and that the finished file has the right size. Only after that does the backup show as stored there, and the node deletes its own copy to free the disk.

If sending fails, the copy on the node stays and the Backups page says why. The panel tries again for a few hours and sends only the parts that are missing. After that, **Try again** on the backup starts it by hand.

Your access key stays in the panel, encrypted. Nodes never see it: they get links that each work for one part of one backup and stop working after a day.

## Add storage {#add}

1. Make a bucket and a key with your provider, as described below. Keep the bucket private.
2. In the panel, open **Admin**, then **Backup storage**, and choose **Add storage**.
3. Pick **Backblaze B2** or **S3 compatible**, then fill in the endpoint, bucket and key.
4. Press **Seal** next to the secret key, then **Save and test**. The panel and a node each write a small file, read it back and delete it.
5. Tick **Use this one by default**, then **Save**.

New backups go there from now on, scheduled ones too. A node can use a different storage: open that storage and tick the node under **Nodes**.

The first-time setup asks for the same details in its **Backups** step.

## Backblaze B2 {#b2}

1. Create a private bucket. Under **Lifecycle Settings**, choose **Keep only the last version**, or deleted backups may still be billed.
2. Copy the **Endpoint** from the bucket, such as `s3.eu-central-003.backblazeb2.com`. The panel takes the region from it.
3. Under **Application Keys**, add a key that is limited to this bucket with **Read and Write** access. The master key does not work here.

The key needs these capabilities: `listBuckets`, `listFiles`, `readFiles`, `writeFiles` and `deleteFiles`.

## Cloudflare R2 {#r2}

1. Create a bucket.
2. Open the R2 API tokens page and create a token with **Object Read & Write**, limited to this bucket.
3. In the panel, pick **S3 compatible**. The endpoint is `https://ACCOUNT_ID.r2.cloudflarestorage.com`, with your own account ID. The panel fills in the region.

## Amazon S3 {#s3}

Create a private bucket and an IAM user for the panel, then give the user this policy with your bucket's name in it:

```json title="IAM policy"
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:ListBucket"],
      "Resource": "arn:aws:s3:::my-backups"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:GetObjectVersion",
        "s3:DeleteObject",
        "s3:DeleteObjectVersion",
        "s3:AbortMultipartUpload",
        "s3:ListMultipartUploadParts"
      ],
      "Resource": "arn:aws:s3:::my-backups/*"
    }
  ]
}
```

In the panel, pick **S3 compatible**, enter the region and leave the endpoint empty.

## MinIO and others {#other}

Pick **S3 compatible** and enter the full address, such as `http://10.0.0.5:9000`. The panel and every node have to reach it. If the address is on a private network, tick **On a private network**, or the panel refuses to connect to it. Leave **Put the bucket name in the path** on unless your provider says otherwise.

An address that starts with `https` needs a certificate from a public authority. The panel and the nodes do not trust self-signed ones.

## What gets removed {#retention}

The daily, weekly and monthly numbers apply to backups made by a schedule. Backups you make by hand stay until you delete them, and locked backups are never removed. The newest backup and the newest one in storage are always kept. The number of backups a server may keep counts for all its storages together.

When uploads keep failing, each server keeps its newest three unsent scheduled backups on the node and older unsent ones are removed, so the disk does not fill up. Admins get a notification, and the storage page says since when it fails and why.

Deleting a backup or a whole server deletes its files from the bucket too. Storage that still holds backups can't be removed or pointed at another bucket. Add a second storage instead. After you delete a server, it can take a few minutes until its files are gone from the bucket and the storage can be removed.

## When the test fails {#errors}

- **The storage does not know this key ID.** The key ID has a typo, or the key was deleted.
- **The secret key is wrong.** Replace it. Providers show it only once, so you may need a new key.
- **There is no bucket with that name.** Check the bucket name and the endpoint.
- **The region is wrong.** The message names the right one when the provider tells the panel.
- **The key is not allowed to do this.** Compare its permissions with the list above.
- **It is on a private network.** Tick **On a private network** if this is your own storage.
- **The clock is wrong.** Run `timedatectl set-ntp true` on the machine that the message names.
- **No answer.** A firewall blocks outgoing traffic. Allow it from the panel and from the node.

## Nodes with their own settings {#targets}

A node can still read a bucket from its own file, `/var/lib/imperium/games/backups/targets.json`. It is used when the storage in the panel has no key. A key in the panel wins over the file. Backups that already went to the node's own bucket can still be restored and deleted on that node.
